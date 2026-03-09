from werkzeug.security import generate_password_hash, check_password_hash
from flask import app, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from Models.Customers.Model import Customer
from DB.Database import db

@app.route('/api/auth/register', methods=['POST', 'OPTIONS'])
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
        
        return jsonify({
            'success': True,
            'message': 'Registration successful',
            'customer': customer.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Registration failed: {str(e)}'
        }), 500

@app.route('/api/auth/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return jsonify({'success': True}), 200
    
    try:
        data = request.get_json()
        
        customer = Customer.query.filter_by(email=data['email']).first()
        
        if not customer:
            return jsonify({
                'success': False,
                'message': 'Invalid email or password'
            }), 401
        
        if not customer.check_password(data['password']):
            return jsonify({
                'success': False,
                'message': 'Invalid email or password'
            }), 401
        
        return jsonify({
            'success': True,
            'message': 'Login successful',
            'customer': customer.to_dict()
        }), 200
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500
