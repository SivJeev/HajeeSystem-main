from flask import Blueprint, request, jsonify
from DB.Database import db
from datetime import datetime

notifications_bp = Blueprint('notifications', __name__)

class Notification(db.Model):
    __tablename__ = 'notifications'
    
    id = db.Column(db.Integer, primary_key=True)
    company = db.Column(db.Integer, nullable=False)
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), default='info')
    priority = db.Column(db.String(20), default='medium')
    read = db.Column(db.Boolean, default=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    insights = db.Column(db.Text)

@notifications_bp.route('', methods=['GET'])
def get_all_notifications():
    try:
        notifications = Notification.query.order_by(Notification.timestamp.desc()).all()
        
        return jsonify({
            'success': True,
            'notifications': [{
                'id': n.id,
                'company': n.company,
                'title': n.title,
                'message': n.message,
                'type': n.type,
                'priority': n.priority,
                'read': n.read,
                'timestamp': n.timestamp.isoformat() if n.timestamp else None,
                'insights': n.insights
            } for n in notifications]
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch notifications: {str(e)}'
        }), 500

@notifications_bp.route('', methods=['POST'])
def create_notification():
    try:
        data = request.get_json()
        
        if not data.get('company') or not data.get('title') or not data.get('message'):
            return jsonify({
                'success': False,
                'message': 'Company, title, and message are required'
            }), 400
        
        notification = Notification(
            company=int(data['company']),
            title=data['title'],
            message=data['message'],
            type=data.get('type', 'info'),
            priority=data.get('priority', 'medium'),
            insights=data.get('metadata', {}).get('insights', '') if isinstance(data.get('metadata'), dict) else data.get('insights', '')
        )
        
        db.session.add(notification)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Notification created successfully',
            'notification': {
                'id': notification.id,
                'company': notification.company,
                'title': notification.title,
                'message': notification.message,
                'type': notification.type,
                'priority': notification.priority,
                'recommendation': notification.message,
                'insights': notification.insights
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to create notification: {str(e)}'
        }), 500

@notifications_bp.route('/<int:id>/read', methods=['PUT'])
def mark_as_read(id):
    try:
        notification = Notification.query.get(id)
        
        if not notification:
            return jsonify({
                'success': False,
                'message': 'Notification not found'
            }), 404
        
        notification.read = True
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Notification marked as read'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to update notification: {str(e)}'
        }), 500

@notifications_bp.route('/<int:id>', methods=['DELETE'])
def delete_notification(id):
    try:
        notification = Notification.query.get(id)
        
        if not notification:
            return jsonify({
                'success': False,
                'message': 'Notification not found'
            }), 404
        
        db.session.delete(notification)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Notification deleted successfully'
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'message': f'Failed to delete notification: {str(e)}'
        }), 500 