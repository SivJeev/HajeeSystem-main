
from app import app, db
from Models.Admin.Users.Model import User
from Models.Admin.Companies.Model import Company
from datetime import datetime

def init_admin_users():
    with app.app_context():
        companies = [
            {'name': 'Aurora Marketing', 'contact_email': 'contact@aurora.com', 'contact_phone': '0111234567'},
            {'name': 'Vibe Marketing', 'contact_email': 'info@vibemarketing.com', 'contact_phone': '0112345678'},
            {'name': 'Silk Marketing', 'contact_email': 'hello@silkmarketing.com', 'contact_phone': '0113456789'}
        ]
        
        company_objects = {}
        for company_data in companies:
            company = Company.query.filter_by(name=company_data['name']).first()
            if not company:
                company = Company(**company_data)
                db.session.add(company)
                db.session.flush() 
            company_objects[company.name] = company
        
        admin = User.query.filter_by(username='admin').first()
        if not admin:
            admin = User(
                username='admin',
                email='admin@dressmarket.com',
                full_name='System Administrator',
                role='admin',
                is_active=True
            )
            admin.set_password('admin123')
            db.session.add(admin)
        
        marketing_users = [
            {
                'username': 'aurora_marketing',
                'email': 'marketing@aurora.com',
                'full_name': 'Aurora Marketing Manager',
                'role': 'marketing',
                'company_name': 'Aurora Marketing',
                'password': 'aurora123'
            },
            {
                'username': 'vibe_marketing',
                'email': 'marketing@vibe.com',
                'full_name': 'Vibe Marketing Executive',
                'role': 'marketing',
                'company_name': 'Vibe Marketing',
                'password': 'vibe123'
            },
            {
                'username': 'silk_marketing',
                'email': 'marketing@silk.com',
                'full_name': 'Silk Marketing Coordinator',
                'role': 'marketing',
                'company_name': 'Silk Marketing',
                'password': 'silk123'
            }
        ]
        
        for user_data in marketing_users:
            user = User.query.filter_by(username=user_data['username']).first()
            if not user:
                company = company_objects.get(user_data['company_name'])
                if company:
                    user = User(
                        username=user_data['username'],
                        email=user_data['email'],
                        full_name=user_data['full_name'],
                        role=user_data['role'],
                        company_id=company.id,
                        is_active=True
                    )
                    user.set_password(user_data['password'])
                    db.session.add(user)
        
        db.session.commit()
        print("Admin and marketing users initialized successfully!")

if __name__ == '__main__':
    init_admin_users()