from flask import Blueprint, request, jsonify
from DB.Database import db
from Models.Sales.Model import Sale
from Models.SaleProduct.Model import SaleProduct
from Models.Payment.Model import Payment
from Models.Customers.Model import Customer
from Models.Dresses.Model import Dress
from datetime import datetime, timedelta
import uuid
import logging

logger = logging.getLogger(__name__)
sales_bp = Blueprint('sales', __name__)

def validate_sale_data(data):
    """Validate sale data before processing"""
    required_fields = ['userId', 'customerName', 'subtotal', 'tax', 'total', 'paymentMethod', 'items']
    
    for field in required_fields:
        if field not in data:
            return False, f'Missing required field: {field}'
    
    if not isinstance(data['items'], list) or len(data['items']) == 0:
        return False, 'Items must be a non-empty list'
    
    for i, item in enumerate(data['items']):
        item_fields = ['productId', 'name', 'price', 'quantity', 'total']
        for field in item_fields:
            if field not in item:
                return False, f'Item {i+1} missing field: {field}'
        
        try:
            float(item['price'])
            int(item['quantity'])
            float(item['total'])
        except (ValueError, TypeError):
            return False, f'Item {i+1} has invalid numeric values'
    
    numeric_fields = ['subtotal', 'tax', 'total']
    for field in numeric_fields:
        try:
            float(data[field])
        except (ValueError, TypeError):
            return False, f'Invalid value for {field}'
    
    return True, ''

@sales_bp.route('', methods=['GET'])
def get_sales_overview():
    """Get sales overview or all sales with items"""
    try:
        is_admin = request.args.get('admin') == 'true' or request.headers.get('X-Admin-Request') == 'true'
        
        if is_admin:
            limit = request.args.get('limit', default=100, type=int)
            if limit > 200:
                limit = 200
            
            sales = Sale.query.order_by(Sale.created_at.desc()).limit(limit).all()
            
            sales_data = []
            for sale in sales:
                sale_items = SaleProduct.query.filter_by(sale_id=sale.id).all()
                
                items = []
                for item in sale_items:
                    items.append({
                        'productId': item.product_id,
                        'product_id': item.product_id,
                        'dress_id': item.product_id,
                        'name': item.product_name,
                        'product_name': item.product_name,
                        'dress_name': item.product_name,
                        'price': float(item.unit_price),
                        'unit_price': float(item.unit_price),
                        'quantity': item.quantity,
                        'total': float(item.total_price),
                        'total_price': float(item.total_price)
                    })
                
                sales_data.append({
                    'id': sale.id,
                    'orderId': sale.order_id,
                    'order_id': sale.order_id,
                    'customerName': sale.customer_name,
                    'customer_name': sale.customer_name,
                    'customerEmail': sale.customer_email,
                    'customer_email': sale.customer_email,
                    'subtotal': float(sale.subtotal),
                    'tax': float(sale.tax),
                    'total': float(sale.total),
                    'paymentMethod': sale.payment_method,
                    'payment_method': sale.payment_method,
                    'paymentStatus': sale.payment_status,
                    'payment_status': sale.payment_status,
                    'orderStatus': sale.order_status,
                    'order_status': sale.order_status,
                    'createdAt': sale.created_at.isoformat() if sale.created_at else None,
                    'created_at': sale.created_at.isoformat() if sale.created_at else None,
                    'userId': sale.user_id,
                    'user_id': sale.user_id,
                    'items': items,
                    'itemCount': len(items)
                })
            
            logger.info(f'Returned {len(sales_data)} sales with items for admin')
            
            return jsonify({
                'success': True,
                'message': 'Sales retrieved successfully',
                'sales': sales_data,
                'count': len(sales_data)
            }), 200
        else:
            total_sales = Sale.query.count()
            total_revenue = db.session.query(db.func.sum(Sale.total)).scalar() or 0
            today_sales = Sale.query.filter(
                db.func.date(Sale.created_at) == datetime.utcnow().date()
            ).count()
            
            return jsonify({
                'success': True,
                'message': 'Sales overview',
                'overview': {
                    'totalSales': total_sales,
                    'totalRevenue': float(total_revenue),
                    'todaySales': today_sales,
                    'avgOrderValue': float(total_revenue / total_sales) if total_sales > 0 else 0
                }
            }), 200
            
    except Exception as e:
        logger.error(f'Failed to get sales overview: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get sales overview: {str(e)}'
        }), 500

@sales_bp.route('/create', methods=['POST'])
def create_sale():
    """Create a new sale with payment and items"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'message': 'No data provided'
            }), 400
        
        is_valid, error_message = validate_sale_data(data)
        if not is_valid:
            return jsonify({
                'success': False,
                'message': error_message
            }), 400
        
        for item in data['items']:
            dress = Dress.query.filter_by(id=item['productId']).first()
            if not dress:
                return jsonify({
                    'success': False,
                    'message': f'Product {item["productId"]} not found'
                }), 404
            
            if dress.stock_quantity < item['quantity']:
                return jsonify({
                    'success': False,
                    'message': f'Insufficient stock for {dress.name}. Available: {dress.stock_quantity}, Requested: {item["quantity"]}'
                }), 400
        
        timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
        unique_id = str(uuid.uuid4())[:8].upper()
        order_id = f"ORD-{timestamp}-{unique_id}"
        
        customer_email = data.get('customerEmail')
        if not customer_email and data['userId'] != 'guest':
            customer = Customer.query.get(data['userId'])
            if customer:
                customer_email = customer.email
        
        sale = Sale(
            order_id=order_id,
            user_id=data['userId'],
            customer_name=data['customerName'],
            customer_email=customer_email or 'guest@example.com',
            subtotal=float(data['subtotal']),
            tax=float(data['tax']),
            total=float(data['total']),
            payment_method=data['paymentMethod'],
            payment_status='pending' if data['paymentMethod'] == 'cash' else 'completed',
            order_status='processing',
            shipping_address=data.get('shippingAddress', 'Not specified'),
            notes=data.get('notes', ''),
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        
        db.session.add(sale)
        db.session.flush()
        
        for item in data['items']:
            sale_product = SaleProduct(
                sale_id=sale.id,
                product_id=item['productId'],
                product_name=item['name'],
                unit_price=float(item['price']),
                quantity=int(item['quantity']),
                total_price=float(item['total']),
                created_at=datetime.utcnow()
            )
            db.session.add(sale_product)
            
            dress = Dress.query.filter_by(id=item['productId']).first()
            if dress:
                dress.stock_quantity -= item['quantity']
                if dress.stock_quantity < 0:
                    dress.stock_quantity = 0
                dress.updated_at = datetime.utcnow()
        
        transaction_id = None
        if data['paymentMethod'] == 'card':
            transaction_id = f"TXN-{int(datetime.now().timestamp())}-{unique_id}"
        
        payment = Payment(
            sale_id=sale.id,
            payment_method=data['paymentMethod'],
            amount=float(data['total']),
            transaction_id=transaction_id,
            payment_status='pending' if data['paymentMethod'] == 'cash' else 'completed',
            payment_date=datetime.utcnow() if data['paymentMethod'] != 'cash' else None,
            notes=f"Payment via {data['paymentMethod']} for order {order_id}",
        )
        db.session.add(payment)
        
        db.session.commit()
        
        logger.info(f'Sale created: {order_id}, Total: {sale.total}, Customer: {sale.customer_name}')
        
        return jsonify({
            'success': True,
            'message': 'Sale created successfully',
            'orderId': order_id,
            'saleId': sale.id,
            'paymentId': payment.id,
            'total': float(sale.total),
            'paymentStatus': sale.payment_status,
            'orderStatus': sale.order_status
        }), 201
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to create sale: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to create sale: {str(e)}'
        }), 500

@sales_bp.route('/update-payment', methods=['POST'])
def update_payment():
    """Update payment status for a sale"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'message': 'No data provided'}), 400
        
        sale_id = data.get('saleId')
        order_id = data.get('orderId')
        
        if not sale_id and not order_id:
            return jsonify({'success': False, 'message': 'Either saleId or orderId is required'}), 400
        
        if sale_id:
            sale = Sale.query.get(sale_id)
        else:
            sale = Sale.query.filter_by(order_id=order_id).first()
        
        if not sale:
            return jsonify({'success': False, 'message': 'Sale not found'}), 404
        
        payment_status = data.get('paymentStatus')
        order_status = data.get('orderStatus')
        
        if payment_status:
            sale.payment_status = payment_status
        
        if order_status:
            sale.order_status = order_status
        
        sale.updated_at = datetime.utcnow()
        
        payment = Payment.query.filter_by(sale_id=sale.id).first()
        if payment:
            if payment_status:
                payment.payment_status = payment_status
            
            if payment_status == 'completed':
                payment.payment_date = datetime.utcnow()
            
            payment.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        logger.info(f'Payment updated: Sale {sale.id}, Status: {sale.payment_status}')
        
        return jsonify({
            'success': True,
            'message': 'Payment updated successfully',
            'orderId': sale.order_id,
            'paymentStatus': sale.payment_status,
            'orderStatus': sale.order_status
        }), 200
        
    except Exception as e:
        db.session.rollback()
        logger.error(f'Failed to update payment: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to update payment: {str(e)}'
        }), 500

@sales_bp.route('/<order_id>', methods=['GET'])
def get_sale(order_id):
    """Get sale details by order ID"""
    try:
        sale = Sale.query.filter_by(order_id=order_id).first()
        
        if not sale:
            return jsonify({'success': False, 'message': 'Order not found'}), 404
        
        items = SaleProduct.query.filter_by(sale_id=sale.id).all()
        items_data = [{
            'productId': item.product_id,
            'name': item.product_name,
            'price': float(item.unit_price),
            'quantity': item.quantity,
            'total': float(item.total_price),
            'createdAt': item.created_at.isoformat() if item.created_at else None
        } for item in items]
        
        payment = Payment.query.filter_by(sale_id=sale.id).first()
        payment_data = {
            'method': payment.payment_method if payment else None,
            'status': payment.payment_status if payment else None,
            'transactionId': payment.transaction_id if payment else None,
            'amount': float(payment.amount) if payment else None,
            'paymentDate': payment.payment_date.isoformat() if payment and payment.payment_date else None
        }
        
        customer_data = None
        if sale.user_id and sale.user_id != 'guest':
            customer = Customer.query.get(sale.user_id)
            if customer:
                customer_data = {
                    'id': customer.id,
                    'name': customer.name,
                    'email': customer.email,
                    'phone': customer.phone,
                    'address': customer.address
                }
        
        return jsonify({
            'success': True,
            'order': {
                'id': sale.id,
                'orderId': sale.order_id,
                'userId': sale.user_id,
                'customerName': sale.customer_name,
                'customerEmail': sale.customer_email,
                'subtotal': float(sale.subtotal),
                'tax': float(sale.tax),
                'total': float(sale.total),
                'paymentMethod': sale.payment_method,
                'paymentStatus': sale.payment_status,
                'orderStatus': sale.order_status,
                'shippingAddress': sale.shipping_address,
                'notes': sale.notes,
                'createdAt': sale.created_at.isoformat() if sale.created_at else None,
                'updatedAt': sale.updated_at.isoformat() if sale.updated_at else None,
                'items': items_data,
                'payment': payment_data,
                'customer': customer_data,
                'itemCount': len(items)
            }
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get sale: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get sale: {str(e)}'
        }), 500

@sales_bp.route('/user/<user_id>', methods=['GET'])
def get_user_sales(user_id):
    """Get all sales for a specific user"""
    try:
        if user_id != 'guest':
            customer = Customer.query.get(user_id)
            if not customer:
                return jsonify({'success': False, 'message': 'User not found'}), 404
        
        sales = Sale.query.filter_by(user_id=user_id).order_by(Sale.created_at.desc()).all()
        
        sales_data = []
        for sale in sales:
            item_count = SaleProduct.query.filter_by(sale_id=sale.id).count()
            
            sales_data.append({
                'id': sale.id,
                'orderId': sale.order_id,
                'total': float(sale.total),
                'subtotal': float(sale.subtotal),
                'tax': float(sale.tax),
                'paymentMethod': sale.payment_method,
                'paymentStatus': sale.payment_status,
                'orderStatus': sale.order_status,
                'createdAt': sale.created_at.isoformat() if sale.created_at else None,
                'itemCount': item_count,
                'customerName': sale.customer_name
            })
        
        return jsonify({
            'success': True,
            'sales': sales_data,
            'count': len(sales_data),
            'userId': user_id
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get user sales: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get sales: {str(e)}'
        }), 500

@sales_bp.route('/admin/recent', methods=['GET'])
def get_recent_sales():
    """Get recent sales for admin dashboard with items"""
    try:
        limit = request.args.get('limit', default=100, type=int)
        if limit > 200:
            limit = 200
        
        sales = Sale.query.order_by(Sale.created_at.desc()).limit(limit).all()
        
        sales_data = []
        for sale in sales:
            sale_items = SaleProduct.query.filter_by(sale_id=sale.id).all()
            
            items = []
            for item in sale_items:
                items.append({
                    'productId': item.product_id,
                    'product_id': item.product_id,
                    'dress_id': item.product_id,
                    'name': item.product_name,
                    'product_name': item.product_name,
                    'dress_name': item.product_name,
                    'price': float(item.unit_price),
                    'unit_price': float(item.unit_price),
                    'quantity': item.quantity,
                    'total': float(item.total_price),
                    'total_price': float(item.total_price)
                })
            
            payment = Payment.query.filter_by(sale_id=sale.id).first()
            
            sales_data.append({
                'id': sale.id,
                'orderId': sale.order_id,
                'order_id': sale.order_id,
                'customerName': sale.customer_name,
                'customer_name': sale.customer_name,
                'customerEmail': sale.customer_email,
                'customer_email': sale.customer_email,
                'total': float(sale.total),
                'subtotal': float(sale.subtotal),
                'tax': float(sale.tax),
                'paymentMethod': sale.payment_method,
                'payment_method': sale.payment_method,
                'paymentStatus': sale.payment_status,
                'payment_status': sale.payment_status,
                'paymentDetail': payment.payment_status if payment else None,
                'orderStatus': sale.order_status,
                'order_status': sale.order_status,
                'createdAt': sale.created_at.isoformat() if sale.created_at else None,
                'created_at': sale.created_at.isoformat() if sale.created_at else None,
                'items': items,
                'itemCount': len(items),
                'userId': sale.user_id,
                'user_id': sale.user_id
            })
        
        total_sales = len(sales_data)
        total_revenue = sum(sale['total'] for sale in sales_data)
        today = datetime.utcnow().date()
        today_sales = Sale.query.filter(
            db.func.date(Sale.created_at) == today
        ).count()
        
        logger.info(f'Returned {len(sales_data)} recent sales with items')
        
        return jsonify({
            'success': True,
            'sales': sales_data,
            'count': total_sales,
            'summary': {
                'totalRevenue': total_revenue,
                'averageOrderValue': total_revenue / total_sales if total_sales > 0 else 0,
                'todaySales': today_sales,
                'totalOrders': total_sales
            }
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get recent sales: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get sales: {str(e)}'
        }), 500

@sales_bp.route('/admin/analytics', methods=['GET'])
def get_sales_analytics():
    """Get sales analytics for dashboard"""
    try:
        days = request.args.get('days', default=30, type=int)
        if days > 365:
            days = 365
        
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=days)
        
        sales = Sale.query.filter(
            Sale.created_at >= start_date,
            Sale.created_at <= end_date
        ).all()
        
        total_revenue = sum(float(sale.total) for sale in sales)
        total_orders = len(sales)
        avg_order_value = total_revenue / total_orders if total_orders > 0 else 0
        
        payment_methods = {}
        for sale in sales:
            method = sale.payment_method
            payment_methods[method] = payment_methods.get(method, 0) + 1
        
        order_statuses = {}
        payment_statuses = {}
        for sale in sales:
            order_statuses[sale.order_status] = order_statuses.get(sale.order_status, 0) + 1
            payment_statuses[sale.payment_status] = payment_statuses.get(sale.payment_status, 0) + 1
        
        daily_sales = {}
        for i in range(7):
            date = (end_date - timedelta(days=i)).date()
            daily_sales[date.isoformat()] = 0
        
        for sale in sales:
            sale_date = sale.created_at.date()
            if sale_date.isoformat() in daily_sales:
                daily_sales[sale_date.isoformat()] += float(sale.total)
        
        sale_products = SaleProduct.query.join(Sale).filter(
            Sale.created_at >= start_date,
            Sale.created_at <= end_date
        ).all()
        
        product_sales = {}
        for sp in sale_products:
            if sp.product_name not in product_sales:
                product_sales[sp.product_name] = {
                    'quantity': 0,
                    'revenue': 0
                }
            product_sales[sp.product_name]['quantity'] += sp.quantity
            product_sales[sp.product_name]['revenue'] += float(sp.total_price)
        
        top_products = sorted(
            [
                {
                    'name': name,
                    'quantity': data['quantity'],
                    'revenue': data['revenue']
                }
                for name, data in product_sales.items()
            ],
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
                'metrics': {
                    'totalRevenue': total_revenue,
                    'totalOrders': total_orders,
                    'avgOrderValue': avg_order_value,
                    'dailyRevenue': total_revenue / days if days > 0 else 0
                },
                'breakdown': {
                    'paymentMethods': payment_methods,
                    'orderStatuses': order_statuses,
                    'paymentStatuses': payment_statuses
                },
                'trends': {
                    'dailySales': daily_sales
                },
                'topProducts': top_products
            }
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get analytics: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get analytics: {str(e)}'
        }), 500

@sales_bp.route('/admin/all', methods=['GET'])
def get_all_sales():
    """Get all sales with filtering options"""
    try:
        status = request.args.get('status')
        payment_status = request.args.get('payment_status')
        payment_method = request.args.get('payment_method')
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        limit = request.args.get('limit', default=100, type=int)
        page = request.args.get('page', default=1, type=int)
        
        query = Sale.query
        
        if status:
            query = query.filter_by(order_status=status)
        if payment_status:
            query = query.filter_by(payment_status=payment_status)
        if payment_method:
            query = query.filter_by(payment_method=payment_method)
        
        if start_date:
            try:
                start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
                query = query.filter(Sale.created_at >= start)
            except ValueError:
                pass
        
        if end_date:
            try:
                end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                query = query.filter(Sale.created_at <= end)
            except ValueError:
                pass
        
        total_sales = query.count()
        offset = (page - 1) * limit
        sales = query.order_by(Sale.created_at.desc()).offset(offset).limit(limit).all()
        
        sales_data = []
        for sale in sales:
            item_count = SaleProduct.query.filter_by(sale_id=sale.id).count()
            payment = Payment.query.filter_by(sale_id=sale.id).first()
            
            sales_data.append({
                'id': sale.id,
                'orderId': sale.order_id,
                'customerName': sale.customer_name,
                'customerEmail': sale.customer_email,
                'total': float(sale.total),
                'paymentMethod': sale.payment_method,
                'paymentStatus': sale.payment_status,
                'paymentTransaction': payment.transaction_id if payment else None,
                'orderStatus': sale.order_status,
                'createdAt': sale.created_at.isoformat() if sale.created_at else None,
                'itemCount': item_count,
                'userId': sale.user_id
            })
        
        return jsonify({
            'success': True,
            'sales': sales_data,
            'pagination': {
                'total': total_sales,
                'page': page,
                'limit': limit,
                'pages': (total_sales + limit - 1) // limit
            },
            'filters': {
                'status': status,
                'payment_status': payment_status,
                'payment_method': payment_method,
                'start_date': start_date,
                'end_date': end_date
            }
        }), 200
        
    except Exception as e:
        logger.error(f'Failed to get all sales: {str(e)}', exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Failed to get sales: {str(e)}'
        }), 500