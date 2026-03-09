from flask import Blueprint, request, jsonify
from DB.Database import db
from Models.Admin.Companies.Model import Company
from Auth.AdminAuth.AdminAuth import admin_token_required

companies_bp = Blueprint('companies', __name__)

@companies_bp.route('', methods=['GET'])
def get_all_companies():
    try:
        companies = Company.query.filter_by(is_active=True).all()
        
        return jsonify({
            'success': True,
            'companies': [{
                'id': c.id,
                'name': c.name,
                'email': c.contact_email,
                'phone': c.contact_phone,
                'address': c.address,
                'created_at': c.created_at.isoformat() if c.created_at else None
            } for c in companies]
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch companies: {str(e)}'
        }), 500

@companies_bp.route('/<int:id>', methods=['GET'])
def get_company(id):
    try:
        company = Company.query.get(id)
        
        if not company:
            return jsonify({
                'success': False,
                'message': 'Company not found'
            }), 404
        
        return jsonify({
            'success': True,
            'company': {
                'id': company.id,
                'name': company.name,
                'email': company.contact_email,
                'phone': company.contact_phone,
                'address': company.address,
                'created_at': company.created_at.isoformat() if company.created_at else None
            }
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch company: {str(e)}'
        }), 500

@companies_bp.route('', methods=['POST'])
@admin_token_required
def create_company(current_user):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        data = request.get_json()
        
        if not data.get('name') or not data.get('email'):
            return jsonify({
                'success': False,
                'message': 'Company name and email are required'
            }), 400
        
        existing = Company.query.filter_by(name=data['name']).first()
        if existing:
            return jsonify({
                'success': False,
                'message': 'Company with this name already exists'
            }), 400
        
        company = Company(
            name=data['name'],
            contact_email=data['email'],
            contact_phone=data.get('phone', ''),
            address=data.get('address', '')
        )
        
        db.session.add(company)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Company created successfully',
            'company': {
                'id': company.id,
                'name': company.name,
                'email': company.contact_email,
                'phone': company.contact_phone,
                'address': company.address
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to create company: {str(e)}'
        }), 500

@companies_bp.route('/<int:id>', methods=['PUT'])
@admin_token_required
def update_company(current_user, id):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        company = Company.query.get(id)
        
        if not company:
            return jsonify({
                'success': False,
                'message': 'Company not found'
            }), 404
        
        data = request.get_json()
        
        if data.get('name'):
            company.name = data['name']
        if data.get('email'):
            company.contact_email = data['email']
        if data.get('phone'):
            company.contact_phone = data['phone']
        if data.get('address'):
            company.address = data['address']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Company updated successfully',
            'company': {
                'id': company.id,
                'name': company.name,
                'email': company.contact_email,
                'phone': company.contact_phone,
                'address': company.address
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to update company: {str(e)}'
        }), 500

@companies_bp.route('/<int:id>', methods=['DELETE'])
@admin_token_required
def delete_company(current_user, id):
    if current_user.role != 'admin':
        return jsonify({'success': False, 'message': 'Admin access required'}), 403
    
    try:
        company = Company.query.get(id)
        
        if not company:
            return jsonify({
                'success': False,
                'message': 'Company not found'
            }), 404
        
        company.is_active = False
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Company deleted successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to delete company: {str(e)}'
        }), 500