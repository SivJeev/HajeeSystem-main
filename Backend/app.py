import traceback
from flask import Flask, jsonify, request
from flask_cors import CORS
from datetime import datetime
from AI.sales_predictor import DressMarketplacePredictor
from DB.Database import db
from flask_bcrypt import Bcrypt
import os

app = Flask(__name__)

app.config['SECRET_KEY'] = 'simple-secret-key-for-assignment'
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:@localhost:3306/dressmarketnew'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

CORS(app, 
     origins=["http://localhost:5173"],
     supports_credentials=True,
     allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
     expose_headers=["Content-Type", "Authorization"])

bcrypt = Bcrypt(app)

with app.app_context():

    from Models.Customers.Model import Customer
    from Models.Admin.Users.Model import User
    from Models.Admin.Companies.Model import Company
    
    from Routes.Customers.Routes import auth_bp, customers_bp
    from Routes.Sales.Routes import sales_bp
    from Auth.AdminAuth.AdminAuth import admin_auth_bp
    from Routes.Dresses.Routes import dresses_bp
    from Routes.Orders.Routes import orders_bp
    from Routes.Notifications.Routes import notifications_bp
    from Routes.Companies.Routes import companies_bp
    from Routes.Users.Routes import users_bp

    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(customers_bp, url_prefix='/api/customers')
    app.register_blueprint(sales_bp, url_prefix='/api/sales')
    app.register_blueprint(admin_auth_bp, url_prefix='/api/admin')
    app.register_blueprint(dresses_bp, url_prefix='/api/dresses')
    app.register_blueprint(orders_bp, url_prefix='/api/orders')
    app.register_blueprint(notifications_bp, url_prefix='/api/notifications')
    app.register_blueprint(companies_bp, url_prefix='/api/companies')
    app.register_blueprint(users_bp, url_prefix='/api/admin/users')

    
    db.create_all()

predictor = None

@app.route('/api/ai/generate_decision', methods=['POST'])
def generate_decision():
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({'success': False, 'message': 'Unauthorized'}), 401
        
        token = auth_header.split(' ')[1]
        
        global predictor
        if predictor is None:
            predictor = DressMarketplacePredictor()
        
        predictor.run_complete_analysis()
        
        return jsonify({
            'success': True,
            'message': 'AI decision generated successfully!',
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        print(f"Error in generate_decision: {e}")
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Error generating AI decision: {str(e)}'
        }), 500


@app.route('/api/health')
def health_check():
    return jsonify({
        'status': 'healthy',
        'message': 'API is running',
        'timestamp': datetime.utcnow().isoformat()
    })

@app.route('/api/test-db')
def test_db():
    try:
        customer_count = Customer.query.count()
        user_count = User.query.count()
        company_count = Company.query.count()
        
        return jsonify({
            'success': True,
            'message': 'Database connected',
            'stats': {
                'customers': customer_count,
                'users': user_count,
                'companies': company_count
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Database error: {str(e)}'
        }), 500

@app.route('/api/routes')
def list_routes():
    routes = []
    for rule in app.url_map.iter_rules():
        if rule.endpoint != 'static':
            routes.append({
                'path': str(rule),
                'methods': sorted(list(rule.methods - {'HEAD', 'OPTIONS'}))
            })
    return jsonify({
        'success': True,
        'routes': sorted(routes, key=lambda x: x['path'])
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000, host='0.0.0.0')