from werkzeug.security import generate_password_hash, check_password_hash
from flask import app
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from DB.Database import db

class SaleProduct(db.Model):
    __tablename__ = 'sale_products'
    
    id = db.Column(db.Integer, primary_key=True)
    sale_id = db.Column(db.Integer, db.ForeignKey('sales.id'), nullable=False)
    product_id = db.Column(db.String(50), nullable=False)
    product_name = db.Column(db.String(200), nullable=False)
    unit_price = db.Column(db.Numeric(10, 2), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    total_price = db.Column(db.Numeric(10, 2), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    sale = db.relationship('Sale', backref='items')
    
    def to_dict(self):
        return {
            'id': self.id,
            'sale_id': self.sale_id,
            'product_id': self.product_id,
            'product_name': self.product_name,
            'unit_price': float(self.unit_price) if self.unit_price else 0,
            'quantity': self.quantity,
            'total_price': float(self.total_price) if self.total_price else 0,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }