from flask import Blueprint, request, jsonify
from flask_bcrypt import Bcrypt
import jwt
import os
from datetime import datetime, timedelta
from functools import wraps
from DB.Database import db
from Models.Admin.Users.Model import User
from Models.Admin.Companies.Model import Company

admin_auth_bp = Blueprint('admin_auth', __name__)
bcrypt = Bcrypt()

SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-admin-secret-key-change-this')

def admin_token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        
        if not token:
            return jsonify({'success': False, 'message': 'Token is missing'}), 401
        
        try:
            if token.startswith('Bearer '):
                token = token[7:]
            
            data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            current_user = User.query.get(data['user_id'])
            
            if not current_user or not current_user.is_active:
                return jsonify({'success': False, 'message': 'Invalid token'}), 401
                
            if current_user.role not in ['admin', 'marketing']:
                return jsonify({'success': False, 'message': 'Unauthorized access'}), 403
                
        except jwt.ExpiredSignatureError:
            return jsonify({'success': False, 'message': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'success': False, 'message': 'Invalid token'}), 401
        
        return f(current_user, *args, **kwargs)
    return decorated

@admin_auth_bp.route('/login', methods=['POST', 'OPTIONS'])
def admin_login():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
    
    try:
        data = request.get_json()
        
        if not data.get('username') or not data.get('password'):
            return jsonify({
                'success': False,
                'message': 'Username and password are required'
            }), 400
        
        user = User.query.filter_by(username=data['username']).first()
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'Invalid credentials'
            }), 401
        
        if not user.is_active:
            return jsonify({
                'success': False,
                'message': 'Account is deactivated. Please contact administrator.'
            }), 401
        
        if not bcrypt.check_password_hash(user.password_hash, data['password']):
            return jsonify({
                'success': False,
                'message': 'Invalid credentials'
            }), 401
        
        if user.role not in ['admin', 'marketing']:
            return jsonify({
                'success': False,
                'message': 'Unauthorized access'
            }), 403
        
        user.last_login = datetime.utcnow()
        db.session.commit()
        
        company_info = None
        if user.role == 'marketing' and user.company_id:
            company = Company.query.get(user.company_id)
            if company:
                company_info = {
                    'id': company.id,
                    'name': company.name,
                    'contact_email': company.contact_email,
                    'contact_phone': company.contact_phone
                }
        
        token = jwt.encode({
            'user_id': user.id,
            'username': user.username,
            'role': user.role,
            'exp': datetime.utcnow() + timedelta(hours=8)
        }, SECRET_KEY, algorithm='HS256')
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company': company_info,
                'last_login': user.last_login.isoformat() if user.last_login else None
            },
            'token': token,
            'redirect_to': '/admin/dashboard' if user.role == 'admin' else '/marketing/dashboard'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Login failed: {str(e)}'
        }), 500

@admin_auth_bp.route('/verify-token', methods=['POST'])
def verify_admin_token():
    try:
        token = request.headers.get('Authorization')
        
        if not token or not token.startswith('Bearer '):
            return jsonify({'success': False, 'message': 'Token is missing'}), 401
        
        token = token[7:]
        
        data = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        user = User.query.get(data['user_id'])
        
        if not user or not user.is_active:
            return jsonify({'success': False, 'message': 'Invalid token'}), 401
        
        if user.role not in ['admin', 'marketing']:
            return jsonify({'success': False, 'message': 'Unauthorized access'}), 403
        
        company_info = None
        if user.role == 'marketing' and user.company_id:
            company = Company.query.get(user.company_id)
            if company:
                company_info = {
                    'id': company.id,
                    'name': company.name,
                    'contact_email': company.contact_email,
                    'contact_phone': company.contact_phone
                }
        
        return jsonify({
            'success': True,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company': company_info,
                'last_login': user.last_login.isoformat() if user.last_login else None
            }
        }), 200
        
    except jwt.ExpiredSignatureError:
        return jsonify({'success': False, 'message': 'Token has expired'}), 401
    except jwt.InvalidTokenError:
        return jsonify({'success': False, 'message': 'Invalid token'}), 401
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@admin_auth_bp.route('/logout', methods=['POST'])
@admin_token_required
def admin_logout(current_user):
    try:
        return jsonify({
            'success': True,
            'message': 'Logout successful'
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@admin_auth_bp.route('/users', methods=['GET'])
@admin_token_required
def get_all_users(current_user):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        users = User.query.all()
        users_data = []
        
        for user in users:
            company_info = None
            if user.company_id:
                company = Company.query.get(user.company_id)
                if company:
                    company_info = company.name
            
            users_data.append({
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company': company_info,
                'is_active': user.is_active,
                'last_login': user.last_login.isoformat() if user.last_login else None,
                'created_at': user.created_at.isoformat() if user.created_at else None
            })
        
        return jsonify({
            'success': True,
            'users': users_data,
            'count': len(users_data)
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch users: {str(e)}'
        }), 500

@admin_auth_bp.route('/companies', methods=['GET'])
@admin_token_required
def get_companies(current_user):
    try:
        companies = Company.query.filter_by(is_active=True).all()
        
        return jsonify({
            'success': True,
            'companies': [{
                'id': c.id,
                'name': c.name,
                'contact_email': c.contact_email,
                'contact_phone': c.contact_phone,
                'address': c.address,
                'created_at': c.created_at.isoformat() if c.created_at else None
            } for c in companies]
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch companies: {str(e)}'
        }), 500

@admin_auth_bp.route('/health', methods=['GET'])
def admin_health():
    return jsonify({
        'success': True,
        'message': 'Admin API is running',
        'timestamp': datetime.utcnow().isoformat()
    }), 200