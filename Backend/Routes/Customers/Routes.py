from flask import Blueprint, request, jsonify
from DB.Database import db
from Models.Customers.Model import Customer
from datetime import datetime, timedelta
import jwt
import os

auth_bp = Blueprint('auth', __name__)
customers_bp = Blueprint('customers', __name__)

JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-this-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXP_DELTA_SECONDS = 86400 * 7

@auth_bp.route('/register', methods=['POST', 'OPTIONS'])
def register():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
    
    try:
        data = request.get_json()
        
        required_fields = ['name', 'email', 'password', 'mobile', 'address', 'dob', 'gender']
        for field in required_fields:
            if not data.get(field):
                return jsonify({
                    'success': False,
                    'message': f'{field} is required'
                }), 400
        
        existing = Customer.query.filter_by(email=data['email']).first()
        if existing:
            return jsonify({
                'success': False,
                'message': 'Email already registered'
            }), 400
        
        customer = Customer(
            name=data['name'],
            email=data['email'],
            mobile=data['mobile'],
            address=data['address'],
            dob=datetime.strptime(data['dob'], '%Y-%m-%d').date(),
            gender=data['gender']
        )
        customer.set_password(data['password'])
        
        db.session.add(customer)
        db.session.commit()
        
        payload = {
            'user_id': customer.id,
            'email': customer.email,
            'exp': datetime.utcnow() + timedelta(seconds=JWT_EXP_DELTA_SECONDS)
        }
        token = jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
        
        return jsonify({
            'success': True,
            'message': 'Registration successful',
            'customer': customer.to_dict(),
            'token': token
        }), 201
        
    except Exception as e:
        db.session.rollback()
        
        return jsonify({
            'success': False,
            'message': f'Registration failed: {str(e)}'
        }), 500

@auth_bp.route('/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
    
    try:
        data = request.get_json()
        
        customer = Customer.query.filter_by(email=data['email']).first()
        
        if not customer or not customer.check_password(data['password']):
            return jsonify({
                'success': False,
                'message': 'Invalid email or password'
            }), 401
        
        if not customer.is_active:
            return jsonify({
                'success': False,
                'message': 'Account is inactive'
            }), 401
        
        payload = {
            'user_id': customer.id,
            'email': customer.email,
            'exp': datetime.utcnow() + timedelta(seconds=JWT_EXP_DELTA_SECONDS)
        }
        token = jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'customer': customer.to_dict(),
            'token': token
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@auth_bp.route('/verify', methods=['POST'])
def verify_token():
    try:
        token = None
        if 'Authorization' in request.headers:
            token = request.headers['Authorization'].split(' ')[1]
        
        if not token:
            return jsonify({
                'success': False,
                'message': 'Token is missing'
            }), 401
        
        try:
            payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
            customer = Customer.query.get(payload['user_id'])
            
            if not customer:
                return jsonify({
                    'success': False,
                    'message': 'User not found'
                }), 404
            
            return jsonify({
                'success': True,
                'customer': customer.to_dict()
            }), 200
            
        except jwt.ExpiredSignatureError:
            return jsonify({
                'success': False,
                'message': 'Token has expired'
            }), 401
        except jwt.InvalidTokenError:
            return jsonify({
                'success': False,
                'message': 'Invalid token'
            }), 401
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Verification failed: {str(e)}'
        }), 500

@auth_bp.route('/logout', methods=['POST'])
def logout():
    return jsonify({
        'success': True,
        'message': 'Logout successful'
    }), 200

@customers_bp.route('/', methods=['GET'])
def get_all_customers():
    try:
        customers = Customer.query.filter_by(is_active=True).all()
        return jsonify({
            'success': True,
            'customers': [c.to_dict() for c in customers]
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@customers_bp.route('/<int:customer_id>', methods=['GET'])
def get_customer(customer_id):
    try:
        customer = Customer.query.get(customer_id)
        if not customer:
            return jsonify({
                'success': False,
                'message': 'Customer not found'
            }), 404
        
        return jsonify({
            'success': True,
            'customer': customer.to_dict()
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@customers_bp.route('/<int:customer_id>', methods=['PUT'])
def update_customer(customer_id):
    try:
        customer = Customer.query.get(customer_id)
        if not customer:
            return jsonify({
                'success': False,
                'message': 'Customer not found'
            }), 404
        
        data = request.get_json()
        
        if 'name' in data:
            customer.name = data['name']
        if 'email' in data:
            customer.email = data['email']
        if 'phone' in data:
            customer.mobile = data['phone']
        if 'mobile' in data:
            customer.mobile = data['mobile']
        if 'address' in data:
            customer.address = data['address']
        if 'city' in data:
            customer.city = data['city']
        if 'postal_code' in data:
            customer.postal_code = data['postal_code']
        if 'dob' in data:
            customer.dob = datetime.strptime(data['dob'], '%Y-%m-%d').date()
        if 'gender' in data:
            customer.gender = data['gender']
        
        customer.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Customer updated successfully',
            'customer': customer.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@customers_bp.route('/<int:customer_id>/deactivate', methods=['PUT'])
def deactivate_customer(customer_id):
    try:
        customer = Customer.query.get(customer_id)
        if not customer:
            return jsonify({
                'success': False,
                'message': 'Customer not found'
            }), 404
        
        customer.is_active = False
        customer.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Customer deactivated successfully'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500