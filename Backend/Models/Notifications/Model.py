
from DB.Database import db
from datetime import datetime
import json

class Notification(db.Model):
    __tablename__ = 'notifications'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), default='info') 
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=False)
    priority = db.Column(db.String(20), default='medium')  
    is_read = db.Column(db.Boolean, default=False)
    read_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)