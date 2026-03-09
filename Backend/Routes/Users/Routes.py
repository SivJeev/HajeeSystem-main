from flask import Blueprint, request, jsonify
from flask_bcrypt import Bcrypt
from DB.Database import db
from Models.Admin.Users.Model import User
from Models.Admin.Companies.Model import Company
from Auth.AdminAuth.AdminAuth import admin_token_required

users_bp = Blueprint('users', __name__)
bcrypt = Bcrypt()

@users_bp.route('', methods=['GET'])
@admin_token_required
def get_all_users(current_user):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        users = User.query.all()
        users_data = []
        
        for user in users:
            users_data.append({
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company': user.company_id,
                'is_active': user.is_active,
                'last_login': user.last_login.isoformat() if user.last_login else None,
                'created_at': user.created_at.isoformat() if user.created_at else None
            })
        
        return jsonify({
            'success': True,
            'users': users_data
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch users: {str(e)}'
        }), 500

@users_bp.route('/<int:id>', methods=['GET'])
@admin_token_required
def get_user(current_user, id):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        user = User.query.get(id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        return jsonify({
            'success': True,
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'company': user.company_id,
                'is_active': user.is_active,
                'last_login': user.last_login.isoformat() if user.last_login else None
            }
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch user: {str(e)}'
        }), 500

@users_bp.route('', methods=['POST'])
@admin_token_required
def create_user(current_user):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        data = request.get_json()
        
        if not data.get('username') or not data.get('email') or not data.get('password'):
            return jsonify({
                'success': False,
                'message': 'Username, email, and password are required'
            }), 400
        
        if User.query.filter_by(username=data['username']).first():
            return jsonify({
                'success': False,
                'message': 'Username already exists'
            }), 400
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({
                'success': False,
                'message': 'Email already exists'
            }), 400
        
        password_hash = bcrypt.generate_password_hash(data['password']).decode('utf-8')
        
        user = User(
            username=data['username'],
            email=data['email'],
            password_hash=password_hash,
            full_name=data.get('full_name', ''),
            role=data.get('role', 'marketing'),
            company_id=int(data['company']) if data.get('company') else None
        )
        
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
                'company': user.company_id
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to create user: {str(e)}'
        }), 500

@users_bp.route('/<int:id>', methods=['PUT'])
@admin_token_required
def update_user(current_user, id):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        user = User.query.get(id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        data = request.get_json()
        
        if data.get('username'):
            existing = User.query.filter_by(username=data['username']).first()
            if existing and existing.id != id:
                return jsonify({
                    'success': False,
                    'message': 'Username already exists'
                }), 400
            user.username = data['username']
        
        if data.get('email'):
            existing = User.query.filter_by(email=data['email']).first()
            if existing and existing.id != id:
                return jsonify({
                    'success': False,
                    'message': 'Email already exists'
                }), 400
            user.email = data['email']
        
        if data.get('full_name'):
            user.full_name = data['full_name']
        
        if data.get('role'):
            user.role = data['role']
        
        if data.get('company'):
            user.company_id = int(data['company'])
        
        if data.get('password'):
            user.password_hash = bcrypt.generate_password_hash(data['password']).decode('utf-8')
        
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
                'company': user.company_id
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to update user: {str(e)}'
        }), 500

@users_bp.route('/<int:id>', methods=['DELETE'])
@admin_token_required
def delete_user(current_user, id):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        user = User.query.get(id)
        
        if not user:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        if user.id == current_user.id:
            return jsonify({
                'success': False,
                'message': 'Cannot delete your own account'
            }), 400
        
        user.is_active = False
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'User deleted successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to delete user: {str(e)}'
        }), 500