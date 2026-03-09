from flask import Blueprint, request, jsonify
from DB.Database import db
from Models.Sales.Model import Sale
from Models.SaleProduct.Model import SaleProduct
from Models.Customers.Model import Customer
from datetime import datetime
from functools import wraps
import jwt
import os
import random
import string
import logging

orders_bp = Blueprint('orders', __name__)

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            token = request.headers['Authorization'].split(' ')[1]
        
        if not token:
            return jsonify({'success': False, 'message': 'Token is missing'}), 401
        
        try:
            data = jwt.decode(token, os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-this-in-production'), algorithms=['HS256'])
            current_user = Customer.query.get(data['user_id'])
        except:
            return jsonify({'success': False, 'message': 'Token is invalid'}), 401
        
        return f(current_user, *args, **kwargs)
    
    return decorated

def generate_order_id():
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    random_string = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"ORD-{timestamp}-{random_string}"


@orders_bp.route('/customer/<int:customer_id>', methods=['GET'])
@token_required
def get_customer_orders(current_user, customer_id):
    try:
        if current_user.id != customer_id:
            return jsonify({
                'success': False,
                'message': 'Unauthorized access'
            }), 403
        
        sales = Sale.query.filter_by(user_id=str(customer_id)).order_by(Sale.created_at.desc()).all()
        
        orders_data = []
        for sale in sales:
            items = SaleProduct.query.filter_by(sale_id=sale.id).all()
            
            order_dict = {
                'id': sale.id,
                'order_number': sale.order_id,
                'customer_id': int(sale.user_id) if sale.user_id else None,
                'total_amount': float(sale.total),
                'status': sale.order_status,
                'payment_method': sale.payment_method,
                'payment_status': sale.payment_status,
                'shipping_address': sale.shipping_address,
                'city': '',
                'postal_code': '',
                'phone': sale.notes.replace('Phone: ', '') if sale.notes and 'Phone:' in sale.notes else '',
                'created_at': sale.created_at.isoformat() if sale.created_at else None,
                'updated_at': sale.updated_at.isoformat() if sale.updated_at else None,
                'items': [
                    {
                        'id': item.id,
                        'order_id': sale.id,
                        'dress_id': int(item.product_id) if item.product_id.isdigit() else None,
                        'dress_name': item.product_name,
                        'quantity': item.quantity,
                        'price': float(item.unit_price),
                        'created_at': item.created_at.isoformat() if item.created_at else None
                    }
                    for item in items
                ]
            }
            
            orders_data.append(order_dict)
        
        return jsonify({
            'success': True,
            'orders': orders_data
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch orders: {str(e)}'
        }), 500

@orders_bp.route('', methods=['POST'])
def create_order():
    try:
        data = request.get_json()
        
        if not data.get('customer_id') or not data.get('items'):
            return jsonify({
                'success': False,
                'message': 'Customer ID and items are required'
            }), 400
        
        customer = Customer.query.get(data['customer_id'])
        if not customer:
            return jsonify({
                'success': False,
                'message': 'Customer not found'
            }), 404
        
        total_amount = float(data.get('total_amount', 0))
        tax = total_amount * 0.0
        subtotal = total_amount - tax
        
        sale = Sale(
            order_id=generate_order_id(),
            user_id=str(data['customer_id']),
            customer_name=customer.name,
            customer_email=customer.email,
            subtotal=subtotal,
            tax=tax,
            total=total_amount,
            payment_method=data.get('payment_method', 'cash'),
            payment_status=data.get('payment_status', 'pending'),
            order_status=data.get('status', 'processing'),
            shipping_address=data.get('shipping_address', customer.address),
            notes=f"Phone: {data.get('phone', customer.mobile)}"
        )
        
        db.session.add(sale)
        db.session.flush()
        
        for item_data in data['items']:
            sale_product = SaleProduct(
                sale_id=sale.id,
                product_id=str(item_data['dress_id']),
                product_name=item_data['dress_name'],
                unit_price=float(item_data['price']),
                quantity=item_data['quantity'],
                total_price=float(item_data['price']) * item_data['quantity']
            )

            db.session.add(sale_product)
        
        db.session.commit()
        
        items = SaleProduct.query.filter_by(sale_id=sale.id).all()
        
        order_dict = {
            'id': sale.id,
            'order_number': sale.order_id,
            'customer_id': int(sale.user_id),
            'total_amount': float(sale.total),
            'status': sale.order_status,
            'payment_method': sale.payment_method,
            'payment_status': sale.payment_status,
            'shipping_address': sale.shipping_address,
            'created_at': sale.created_at.isoformat(),
            'updated_at': sale.updated_at.isoformat(),
            'items': [
                {
                    'id': item.id,
                    'order_id': sale.id,
                    'dress_id': int(item.product_id),
                    'dress_name': item.product_name,
                    'quantity': item.quantity,
                    'price': float(item.unit_price)
                }
                for item in items
            ]
        }
        
        return jsonify({
            'success': True,
            'message': 'Order created successfully',
            'order': order_dict
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to create order: {str(e)}'
        }), 500

@orders_bp.route('/<int:order_id>', methods=['GET'])
def get_order(order_id):
    try:
        sale = Sale.query.get(order_id)
        
        if not sale:
            return jsonify({
                'success': False,
                'message': 'Order not found'
            }), 404
        
        items = SaleProduct.query.filter_by(sale_id=sale.id).all()
        
        order_dict = {
            'id': sale.id,
            'order_number': sale.order_id,
            'customer_id': int(sale.user_id) if sale.user_id else None,
            'total_amount': float(sale.total),
            'status': sale.order_status,
            'payment_method': sale.payment_method,
            'payment_status': sale.payment_status,
            'shipping_address': sale.shipping_address,
            'created_at': sale.created_at.isoformat() if sale.created_at else None,
            'updated_at': sale.updated_at.isoformat() if sale.updated_at else None,
            'items': [
                {
                    'id': item.id,
                    'order_id': sale.id,
                    'dress_id': int(item.product_id) if item.product_id.isdigit() else None,
                    'dress_name': item.product_name,
                    'quantity': item.quantity,
                    'price': float(item.unit_price)
                }
                for item in items
            ]
        }
        
        return jsonify({
            'success': True,
            'order': order_dict
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch order: {str(e)}'
        }), 500

@orders_bp.route('/<int:order_id>', methods=['PUT'])
def update_order(order_id):
    try:
        sale = Sale.query.get(order_id)
        
        if not sale:
            return jsonify({
                'success': False,
                'message': 'Order not found'
            }), 404
        
        data = request.get_json()
        
        if 'status' in data:
            sale.order_status = data['status']
        if 'payment_status' in data:
            sale.payment_status = data['payment_status']
        if 'payment_method' in data:
            sale.payment_method = data['payment_method']
        if 'shipping_address' in data:
            sale.shipping_address = data['shipping_address']
        
        sale.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        order_dict = {
            'id': sale.id,
            'order_number': sale.order_id,
            'customer_id': int(sale.user_id) if sale.user_id else None,
            'total_amount': float(sale.total),
            'status': sale.order_status,
            'payment_method': sale.payment_method,
            'payment_status': sale.payment_status,
            'shipping_address': sale.shipping_address,
            'created_at': sale.created_at.isoformat() if sale.created_at else None,
            'updated_at': sale.updated_at.isoformat() if sale.updated_at else None
        }
        
        return jsonify({
            'success': True,
            'message': 'Order updated successfully',
            'order': order_dict
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to update order: {str(e)}'
        }), 500

@orders_bp.route('', methods=['GET'])
def get_all_orders():
    try:
        sales = Sale.query.order_by(Sale.created_at.desc()).all()
        
        orders_data = []
        for sale in sales:
            items = SaleProduct.query.filter_by(sale_id=sale.id).all()
            
            order_dict = {
                'id': sale.id,
                'order_number': sale.order_id,
                'customer_id': int(sale.user_id) if sale.user_id else None,
                'customer_name': sale.customer_name,
                'customer_email': sale.customer_email,
                'total_amount': float(sale.total),
                'status': sale.order_status,
                'payment_method': sale.payment_method,
                'payment_status': sale.payment_status,
                'shipping_address': sale.shipping_address,
                'created_at': sale.created_at.isoformat() if sale.created_at else None,
                'updated_at': sale.updated_at.isoformat() if sale.updated_at else None,
                'items': [
                    {
                        'id': item.id,
                        'order_id': sale.id,
                        'dress_id': int(item.product_id) if item.product_id.isdigit() else None,
                        'dress_name': item.product_name,
                        'quantity': item.quantity,
                        'price': float(item.unit_price)
                    }
                    for item in items
                ]
            }
            
            orders_data.append(order_dict)
        
        return jsonify({
            'success': True,
            'orders': orders_data
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch orders: {str(e)}'
        }), 500