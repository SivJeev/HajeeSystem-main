from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from DB.Database import db
from Models.Admin.Users.Model import User
from Models.Admin.Companies.Model import Company
from Models.Dresses.Model import Dress
from Models.Sales.Model import Sale
from Models.SaleProduct.Model import SaleProduct
from Models.Notifications.Model import Notification
from datetime import datetime, timedelta
import logging
from sqlalchemy import func, desc

logger = logging.getLogger(__name__)
admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

def is_admin(user_id):
    user = User.query.get(user_id)
    return user and user.role == 'admin'

@admin_bp.route('/dashboard-stats', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    """Get comprehensive dashboard statistics"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        today = datetime.utcnow().date()
        week_ago = today - timedelta(days=7)
        month_ago = today - timedelta(days=30)
        
        total_companies = Company.query.count()
        total_users = User.query.count()
        total_dresses = Dress.query.count()
        
        total_sales = Sale.query.count()
        total_revenue = db.session.query(func.sum(Sale.total)).scalar() or 0
        
        today_sales = Sale.query.filter(func.date(Sale.created_at) == today).count()
        today_revenue = db.session.query(func.sum(Sale.total)).filter(
            func.date(Sale.created_at) == today
        ).scalar() or 0
        
        week_sales = Sale.query.filter(Sale.created_at >= week_ago).count()
        week_revenue = db.session.query(func.sum(Sale.total)).filter(
            Sale.created_at >= week_ago
        ).scalar() or 0
        
        month_sales = Sale.query.filter(Sale.created_at >= month_ago).count()
        month_revenue = db.session.query(func.sum(Sale.total)).filter(
            Sale.created_at >= month_ago
        ).scalar() or 0
        
        active_users = User.query.filter(
            User.last_login >= month_ago
        ).count() if hasattr(User, 'last_login') else total_users
        
        low_stock = Dress.query.filter(Dress.stock_quantity < 10).count()
        out_of_stock = Dress.query.filter(Dress.stock_quantity == 0).count()
        
        pending_orders = Sale.query.filter_by(order_status='pending').count()
        
        stats = {
            'overview': {
                'totalCompanies': total_companies,
                'totalUsers': total_users,
                'totalProducts': total_dresses,
                'activeUsers': active_users
            },
            'sales': {
                'total': {
                    'orders': total_sales,
                    'revenue': float(total_revenue),
                    'avgOrder': float(total_revenue / total_sales) if total_sales > 0 else 0
                },
                'today': {
                    'orders': today_sales,
                    'revenue': float(today_revenue)
                },
                'week': {
                    'orders': week_sales,
                    'revenue': float(week_revenue)
                },
                'month': {
                    'orders': month_sales,
                    'revenue': float(month_revenue)
                }
            },
            'inventory': {
                'lowStock': low_stock,
                'outOfStock': out_of_stock,
                'totalProducts': total_dresses,
                'inStock': total_dresses - out_of_stock
            },
            'orders': {
                'pending': pending_orders,
                'processing': Sale.query.filter_by(order_status='processing').count(),
                'completed': Sale.query.filter_by(order_status='completed').count(),
                'cancelled': Sale.query.filter_by(order_status='cancelled').count()
            }
        }
        
        return jsonify({
            'success': True,
            'stats': stats
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get dashboard stats: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get dashboard stats: {str(e)}'
        }), 500

@admin_bp.route('/analytics/sales', methods=['GET'])
@jwt_required()
def get_sales_analytics():
    """Get detailed sales analytics"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        days = request.args.get('days', default=30, type=int)
        if days > 365:
            days = 365
        
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        
        sales = Sale.query.filter(
            Sale.created_at >= start_date,
            Sale.created_at <= end_date
        ).all()
        
        companies = Company.query.all()
        company_performance = []
        
        for company in companies:
            company_dresses = Dress.query.filter_by(company_id=company.id).all()
            dress_ids = [d.id for d in company_dresses]
            
            sales_items = SaleProduct.query.filter(
                SaleProduct.product_id.in_(dress_ids)
            ).all()
            
            revenue = sum(float(item.total_price) for item in sales_items)
            units = sum(item.quantity for item in sales_items)
            transactions = len(set(item.sale_id for item in sales_items))
            
            company_performance.append({
                'id': company.id,
                'name': company.name,
                'revenue': revenue,
                'units': units,
                'transactions': transactions,
                'avgOrderValue': revenue / transactions if transactions > 0 else 0
            })
        
        company_performance.sort(key=lambda x: x['revenue'], reverse=True)
        
        all_dresses = Dress.query.all()
        category_sales = {}
        
        for dress in all_dresses:
            if dress.category not in category_sales:
                category_sales[dress.category] = {'revenue': 0, 'units': 0, 'transactions': 0}
        
        for sale_item in SaleProduct.query.all():
            dress = next((d for d in all_dresses if d.id == sale_item.product_id), None)
            if dress and dress.category:
                category_sales[dress.category]['revenue'] += float(sale_item.total_price)
                category_sales[dress.category]['units'] += sale_item.quantity
                category_sales[dress.category]['transactions'] += 1
        
        category_data = [
            {
                'name': category,
                'revenue': data['revenue'],
                'units': data['units'],
                'transactions': data['transactions']
            }
            for category, data in category_sales.items()
            if data['revenue'] > 0
        ]
        category_data.sort(key=lambda x: x['revenue'], reverse=True)
        
        daily_sales = {}
        for i in range(min(days, 30)):
            date = (end_date - timedelta(days=i)).date()
            daily_sales[date.isoformat()] = {'revenue': 0, 'transactions': 0}
        
        for sale in sales:
            sale_date = sale.created_at.date()
            if sale_date.isoformat() in daily_sales:
                daily_sales[sale_date.isoformat()]['revenue'] += float(sale.total)
                daily_sales[sale_date.isoformat()]['transactions'] += 1
        
        daily_data = []
        for i in range(min(days, 30)):
            date = (end_date - timedelta(days=i)).date()
            data = daily_sales.get(date.isoformat(), {'revenue': 0, 'transactions': 0})
            daily_data.insert(0, {
                'date': date.strftime('%b %d'),
                'revenue': data['revenue'],
                'transactions': data['transactions']
            })
        
        top_products_data = []
        all_sale_items = SaleProduct.query.join(Sale).filter(
            Sale.created_at >= start_date,
            Sale.created_at <= end_date
        ).all()
        
        product_sales = {}
        for item in all_sale_items:
            dress = Dress.query.get(item.product_id)
            if dress:
                if dress.id not in product_sales:
                    product_sales[dress.id] = {
                        'name': dress.name,
                        'category': dress.category,
                        'company': Company.query.get(dress.company_id).name if dress.company_id else 'Unknown',
                        'revenue': 0,
                        'units': 0
                    }
                product_sales[dress.id]['revenue'] += float(item.total_price)
                product_sales[dress.id]['units'] += item.quantity
        
        top_products = sorted(
            product_sales.values(),
            key=lambda x: x['revenue'],
            reverse=True
        )[:10]
        
        return jsonify({
            'success': True,
            'analytics': {
                'period': {
                    'start': start_date.isoformat(),
                    'end': end_date.isoformat(),
                    'days': days
                },
                'companyPerformance': company_performance,
                'salesByCategory': category_data,
                'dailySales': daily_data,
                'topProducts': top_products,
                'summary': {
                    'totalRevenue': sum(c['revenue'] for c in company_performance),
                    'totalUnits': sum(c['units'] for c in company_performance),
                    'totalTransactions': sum(c['transactions'] for c in company_performance),
                    'avgOrderValue': sum(c['revenue'] for c in company_performance) / 
                                    sum(c['transactions'] for c in company_performance) 
                                    if sum(c['transactions'] for c in company_performance) > 0 else 0
                }
            }
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get sales analytics: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get sales analytics: {str(e)}'
        }), 500

@admin_bp.route('/companies', methods=['GET'])
@jwt_required()
def get_companies():
    """Get all companies"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        companies = Company.query.all()
        
        companies_data = []
        for company in companies:
            user_count = User.query.filter_by(company_id=company.id).count()
            
            product_count = Dress.query.filter_by(company_id=company.id).count()
            
            companies_data.append({
                'id': company.id,
                'name': company.name,
                'email': company.email,
                'phone': company.phone,
                'address': company.address,
                'created_at': company.created_at.isoformat() if company.created_at else None,
                'updated_at': company.updated_at.isoformat() if company.updated_at else None,
                'stats': {
                    'users': user_count,
                    'products': product_count
                }
            })
        
        return jsonify({
            'success': True,
            'companies': companies_data,
            'count': len(companies_data)
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get companies: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get companies: {str(e)}'
        }), 500

@admin_bp.route('/companies', methods=['POST'])
@jwt_required()
def create_company():
    """Create a new company"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        required_fields = ['name', 'email']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'success': False, 'message': f'{field} is required'}), 400
        
        existing = Company.query.filter(
            (Company.name == data['name']) | (Company.email == data['email'])
        ).first()
        
        if existing:
            return jsonify({'success': False, 'message': 'Company with this name or email already exists'}), 400
        
        company = Company(
            name=data['name'],
            email=data['email'],
            phone=data.get('phone', ''),
            address=data.get('address', ''),
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        
        db.session.add(company)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Company created successfully',
            'company': {
                'id': company.id,
                'name': company.name,
                'email': company.email,
                'phone': company.phone,
                'address': company.address
            }
        }), 201
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to create company: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to create company: {str(e)}'
        }), 500

@admin_bp.route('/companies/<int:company_id>', methods=['PUT'])
@jwt_required()
def update_company(company_id):
    """Update a company"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        company = Company.query.get(company_id)
        
        if not company:
            return jsonify({'success': False, 'message': 'Company not found'}), 404
        
        if 'name' in data:
            company.name = data['name']
        if 'email' in data:
            existing = Company.query.filter(
                Company.email == data['email'],
                Company.id != company_id
            ).first()
            if existing:
                return jsonify({'success': False, 'message': 'Email already exists'}), 400
            company.email = data['email']
        if 'phone' in data:
            company.phone = data.get('phone', '')
        if 'address' in data:
            company.address = data.get('address', '')
        
        company.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Company updated successfully',
            'company': {
                'id': company.id,
                'name': company.name,
                'email': company.email,
                'phone': company.phone,
                'address': company.address
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to update company: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to update company: {str(e)}'
        }), 500

@admin_bp.route('/companies/<int:company_id>', methods=['DELETE'])
@jwt_required()
def delete_company(company_id):
    """Delete a company"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        company = Company.query.get(company_id)
        
        if not company:
            return jsonify({'success': False, 'message': 'Company not found'}), 404
        
        user_count = User.query.filter_by(company_id=company_id).count()
        product_count = Dress.query.filter_by(company_id=company_id).count()
        
        if user_count > 0 or product_count > 0:
            return jsonify({
                'success': False,
                'message': f'Cannot delete company with {user_count} users and {product_count} products'
            }), 400
        
        db.session.delete(company)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Company deleted successfully'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to delete company: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to delete company: {str(e)}'
        }), 500

@admin_bp.route('/users', methods=['GET'])
@jwt_required()
def get_users():
    """Get all users"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        users = User.query.all()
        
        users_data = []
        for user in users:
            company = Company.query.get(user.company_id) if user.company_id else None
            
            users_data.append({
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company_id': user.company_id,
                'company_name': company.name if company else None,
                'created_at': user.created_at.isoformat() if user.created_at else None,
                'last_login': user.last_login.isoformat() if user.last_login else None,
                'is_active': user.is_active if hasattr(user, 'is_active') else True
            })
        
        return jsonify({
            'success': True,
            'users': users_data,
            'count': len(users_data)
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get users: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get users: {str(e)}'
        }), 500

@admin_bp.route('/users', methods=['POST'])
@jwt_required()
def create_user():
    """Create a new user"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        required_fields = ['username', 'email', 'password', 'full_name', 'role', 'company_id']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'success': False, 'message': f'{field} is required'}), 400
        
        existing = User.query.filter(
            (User.username == data['username']) | (User.email == data['email'])
        ).first()
        
        if existing:
            return jsonify({'success': False, 'message': 'Username or email already exists'}), 400
        
        company = Company.query.get(data['company_id'])
        if not company:
            return jsonify({'success': False, 'message': 'Company not found'}), 400
        
        user = User(
            username=data['username'],
            email=data['email'],
            full_name=data['full_name'],
            role=data['role'],
            company_id=data['company_id'],
            created_at=datetime.utcnow(),
            last_login=datetime.utcnow()
        )
        
        if hasattr(user, 'set_password'):
            user.set_password(data['password'])
        else:
            user.password = data['password']
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'User created successfully',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company_id': user.company_id
            }
        }), 201
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to create user: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to create user: {str(e)}'
        }), 500

@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@jwt_required()
def update_user(user_id):
    """Update a user"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        if 'username' in data:
            existing = User.query.filter(
                User.username == data['username'],
                User.id != user_id
            ).first()
            if existing:
                return jsonify({'success': False, 'message': 'Username already exists'}), 400
            user.username = data['username']
        
        if 'email' in data:
            existing = User.query.filter(
                User.email == data['email'],
                User.id != user_id
            ).first()
            if existing:
                return jsonify({'success': False, 'message': 'Email already exists'}), 400
            user.email = data['email']
        
        if 'full_name' in data:
            user.full_name = data['full_name']
        
        if 'role' in data:
            user.role = data['role']
        
        if 'company_id' in data:
            company = Company.query.get(data['company_id'])
            if not company:
                return jsonify({'success': False, 'message': 'Company not found'}), 400
            user.company_id = data['company_id']
        
        if 'password' in data and data['password']:
            if hasattr(user, 'set_password'):
                user.set_password(data['password'])
            else:
                user.password = data['password']
        
        if 'is_active' in data and hasattr(user, 'is_active'):
            user.is_active = data['is_active']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'User updated successfully',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company_id': user.company_id
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to update user: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to update user: {str(e)}'
        }), 500

@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@jwt_required()
def delete_user(user_id):
    """Delete a user"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        if current_user_id == user_id:
            return jsonify({'success': False, 'message': 'Cannot delete your own account'}), 400
        
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        db.session.delete(user)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'User deleted successfully'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to delete user: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to delete user: {str(e)}'
        }), 500

@admin_bp.route('/ai-insights', methods=['GET'])
@jwt_required()
def get_ai_insights():
    """Get AI-generated insights for dashboard"""
    try:
        current_user_id = get_jwt_identity()
        
        if not is_admin(current_user_id):
            return jsonify({'success': False, 'message': 'Admin access required'}), 403
        
        insights = []
        
        companies = Company.query.all()
        company_performance = []
        
        for company in companies:
            company_dresses = Dress.query.filter_by(company_id=company.id).all()
            dress_ids = [d.id for d in company_dresses]
            
            if not dress_ids:
                continue
                
            sales_items = SaleProduct.query.filter(
                SaleProduct.product_id.in_(dress_ids)
            ).all()
            
            revenue = sum(float(item.total_price) for item in sales_items)
            company_performance.append({
                'company': company,
                'revenue': revenue
            })
        
        if company_performance:
            top_company = max(company_performance, key=lambda x: x['revenue'])
            if top_company['revenue'] > 0:
                insights.append(
                    f"{top_company['company'].name} is the top performer with Rs. {top_company['revenue']:,.2f} in revenue."
                )
        
        low_stock_products = Dress.query.filter(Dress.stock_quantity < 10).count()
        if low_stock_products > 0:
            insights.append(
                f"{low_stock_products} products across all companies are running low on stock."
            )
        
        all_dresses = Dress.query.all()
        category_revenue = {}
        
        for sale_item in SaleProduct.query.all():
            dress = next((d for d in all_dresses if d.id == sale_item.product_id), None)
            if dress and dress.category:
                if dress.category not in category_revenue:
                    category_revenue[dress.category] = 0
                category_revenue[dress.category] += float(sale_item.total_price)
        
        if category_revenue:
            top_category = max(category_revenue.items(), key=lambda x: x[1])
            insights.append(
                f"{top_category[0]} is the best-selling category with Rs. {top_category[1]:,.2f} in revenue."
            )
        
        if len(company_performance) > 1:
            avg_revenue = sum(c['revenue'] for c in company_performance) / len(company_performance)
            weak_companies = [c for c in company_performance if c['revenue'] < avg_revenue * 0.3]
            
            if weak_companies:
                insights.append(
                    f"{len(weak_companies)} companies are performing below average and may need attention."
                )
        
        total_dresses = Dress.query.count()
        in_stock_dresses = Dress.query.filter(Dress.stock_quantity > 0).count()
        stock_health = (in_stock_dresses / total_dresses * 100) if total_dresses > 0 else 0
        
        if stock_health < 70:
            insights.append(
                f"Overall inventory health is low ({stock_health:.1f}% in stock). Consider restocking."
            )
        
        current_month = datetime.utcnow().month
        seasonal_categories = {
            (12, 1, 2): 'Winter',
            (3, 4, 5): 'Spring',
            (6, 7, 8): 'Summer',
            (9, 10, 11): 'Fall'
        }
        
        current_season = None
        for months, season in seasonal_categories.items():
            if current_month in months:
                current_season = season
                break
        
        if current_season:
            insights.append(
                f"It's {current_season} season. Consider promoting seasonal collections."
            )
        
        return jsonify({
            'success': True,
            'insights': insights,
            'count': len(insights),
            'generated_at': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get AI insights: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get AI insights: {str(e)}'
        }), 500