from flask import Blueprint, request, jsonify
from sqlalchemy import text
from DB.Database import db
from Models.Dresses.Model import Dress
from Models.Sales.Model import Sale
from .RFRecommender import RandomForestRecommender
from datetime import datetime

dresses_bp = Blueprint('dresses', __name__)

try:
    rf_recommender = RandomForestRecommender()
except Exception as e:
    rf_recommender = None


def get_recommendation_reason(dress, customer_features, segment_data=None):
    """Generate personalized recommendation reasons"""
    reasons = []
    age = customer_features.get('age', 25)
    gender = customer_features.get('gender', 'Male')
    budget = customer_features.get('budget', 5000)
    is_new_customer = customer_features.get('is_new_customer', True)
    
    if segment_data and segment_data.get('similar_customers_count', 0) > 0:
        similar_count = segment_data['similar_customers_count']
        reasons.append(f"Popular among {similar_count} similar customers")
    
    dress_price = dress.get('price', 0)
    if dress_price <= budget * 0.6:
        reasons.append("Great value deal")
    elif dress_price <= budget:
        reasons.append("Fits your budget")
    
    if not reasons:
        reasons.append("Recommended based on your profile")
    
    return " • ".join(reasons[:3])


@dresses_bp.route('/segment/recommend', methods=['GET', 'OPTIONS'])
def get_segment_recommendations():
    """Get recommendations based on customer segmentation"""
    
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
       
        customer_id = request.args.get('customer_id', type=int)
        age = request.args.get('age', type=int)
        gender = request.args.get('gender')
        budget = request.args.get('budget', type=float, default=10000)
        limit = request.args.get('limit', type=int, default=50)
        
        if not age or not gender:
            return jsonify({
                'success': False,
                'message': 'Age and gender are required'
            }), 400
        
        if not rf_recommender:
            return jsonify({
                'success': False,
                'message': 'Recommendation engine not available'
            }), 500
        
        is_new_customer = True
        if customer_id:
            purchase_count = Sale.query.filter_by(user_id=customer_id).count()
            is_new_customer = purchase_count <= 2
        
        customer_features = {
            'age': age,
            'gender': gender,
            'budget': budget,
            'customer_id': customer_id,
            'is_new_customer': is_new_customer,
            'purchase_history': 0 if is_new_customer else 5
        }
        
        recommendations, segment_insights = rf_recommender.get_customer_segment_recommendations(
            customer_features, limit
        )
        
        if recommendations.empty:
            return jsonify({
                'success': False,
                'message': 'No recommendations available'
            }), 404
        
        dresses_data = []
        for _, row in recommendations.iterrows():
            dress = Dress.query.get(int(row['id']))
            if dress:
                dress_dict = dress.to_dict()
                dress_dict.update({
                    'is_recommended': True,
                    'recommendation_score': round(float(row.get('recommendation_score', 0)), 2),
                    'ai_confidence': min(95, round(float(row.get('recommendation_score', 0)), 0)),
                    'segment_popularity': int(row.get('segment_popularity', 0)),
                    'segment_customers': int(row.get('segment_customers', 0)),
                    'recommended_reason': get_recommendation_reason(
                        dress_dict, 
                        customer_features,
                        segment_insights
                    ),
                    'customer_type': 'new_customer' if is_new_customer else 'returning_customer',
                    'match_quality': 'excellent' if row.get('recommendation_score', 0) >= 80 else 
                                    'good' if row.get('recommendation_score', 0) >= 60 else 'fair'
                })
                dresses_data.append(dress_dict)
        
        return jsonify({
            'success': True,
            'dresses': dresses_data,
            'count': len(dresses_data),
            'segment_insights': {
                'similar_customers_found': segment_insights.get('similar_customers_count', 0),
                'recommendation_engine': segment_insights.get('recommendation_engine', 'customer_segmentation'),
                'rf_model_used': segment_insights.get('rf_enhanced', False),
                'top_categories': [cat['category'] for cat in segment_insights.get('segment_patterns', {}).get('top_categories', [])[:5]],
                'fallback_used': segment_insights.get('fallback_used', False)
            },
            'customer_profile': {
                'customer_id': customer_id,
                'age': age,
                'gender': gender,
                'budget': budget,
                'customer_type': 'new_customer' if is_new_customer else 'returning_customer',
                'is_new': is_new_customer
            }
        }), 200
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Failed to generate recommendations: {str(e)}'
        }), 500

@dresses_bp.route('/segment/analysis', methods=['GET', 'OPTIONS'])
def analyze_customer_segment():
    """Analyze customer segment patterns"""
    
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        
        customer_id = request.args.get('customer_id', type=int)
        age = request.args.get('age', type=int)
        gender = request.args.get('gender')
        
        if not age or not gender:
            return jsonify({
                'success': False,
                'message': 'Age and gender are required'
            }), 400
        
        if not rf_recommender:
            return jsonify({
                'success': False,
                'message': 'Recommendation engine not available'
            }), 500
        
        customer_features = {
            'age': age,
            'gender': gender,
            'is_new_customer': True,
            'customer_id': customer_id
        }
        
        similar_customers = rf_recommender.segmentation_engine.find_similar_customers(
            customer_features, limit=100
        )
        
        segment_patterns = rf_recommender.segmentation_engine.get_segment_purchase_patterns(
            similar_customers
        )
        
        return jsonify({
            'success': True,
            'segment_analysis': {
                'similar_customers_count': len(similar_customers),
                'demographics': {
                    'age_range': f"{age-7}-{age+7}",
                    'gender': gender,
                    'sample_size': len(similar_customers)
                },
                'purchase_patterns': {
                    'total_purchases': segment_patterns.get('total_purchases', 0),
                    'avg_purchase_price': round(segment_patterns.get('avg_purchase_price', 0), 2),
                    'top_categories': segment_patterns.get('top_categories', [])[:10],
                    'most_popular_dresses': segment_patterns.get('top_dresses', [])[:10]
                }
            }
        }), 200
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Failed to analyze segment: {str(e)}'
        }), 500

@dresses_bp.route('', methods=['GET'])
@dresses_bp.route('/', methods=['GET'])
def get_all_dresses():
    """Get all dresses"""
    try:
        print("📦 Getting all dresses")
        dresses = Dress.query.filter_by(is_available=True).all()
        dresses_data = [dress.to_dict() for dress in dresses]
        
        return jsonify({
            'success': True,
            'dresses': dresses_data,
            'count': len(dresses_data)
        }), 200
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to fetch dresses: {str(e)}'
        }), 500

@dresses_bp.route('/<int:dress_id>', methods=['GET'])
def get_dress(dress_id):
    """Get single dress by ID"""
    try:
        dress = Dress.query.get(dress_id)
        if not dress:
            return jsonify({'success': False, 'message': 'Dress not found'}), 404
        return jsonify({'success': True, 'dress': dress.to_dict()}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': f'Failed: {str(e)}'}), 500

@dresses_bp.route('', methods=['POST'])
def create_dress():
    try:
        data = request.get_json()
        if not data.get('name') or not data.get('category') or not data.get('price'):
            return jsonify({'success': False, 'message': 'Name, category, and price are required'}), 400
        
        dress = Dress(
            name=data['name'],
            description=data.get('description', ''),
            category=data['category'],
            size=data.get('size', 'M'),
            color=data.get('color', 'Mixed'),
            price=float(data['price']),
            stock_quantity=int(data.get('stock_quantity', 0)),
            image_url=data.get('image_url', ''),
            company=data.get('company'),
            is_available=data.get('is_available', True)
        )
        
        db.session.add(dress)
        db.session.commit()
        return jsonify({'success': True, 'message': 'Dress created', 'dress': dress.to_dict()}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to create dress: {str(e)}'}), 500

@dresses_bp.route('/<int:dress_id>', methods=['PUT'])
def update_dress(dress_id):
    try:
        dress = Dress.query.get(dress_id)
        if not dress:
            return jsonify({'success': False, 'message': 'Dress not found'}), 404
        
        data = request.get_json()
        if 'name' in data: dress.name = data['name']
        if 'description' in data: dress.description = data['description']
        if 'category' in data: dress.category = data['category']
        if 'size' in data: dress.size = data['size']
        if 'color' in data: dress.color = data['color']
        if 'price' in data: dress.price = float(data['price'])
        if 'stock_quantity' in data: dress.stock_quantity = int(data['stock_quantity'])
        if 'image_url' in data: dress.image_url = data['image_url']
        if 'company' in data: dress.company = data['company']
        if 'is_available' in data: dress.is_available = data['is_available']
        
        dress.updated_at = datetime.utcnow()
        db.session.commit()
        return jsonify({'success': True, 'message': 'Dress updated', 'dress': dress.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to update dress: {str(e)}'}), 500

@dresses_bp.route('/<int:dress_id>', methods=['DELETE'])
def delete_dress(dress_id):
    try:
        dress = Dress.query.get(dress_id)
        if not dress:
            return jsonify({'success': False, 'message': 'Dress not found'}), 404
        
        db.session.delete(dress)
        db.session.commit()
        return jsonify({'success': True, 'message': 'Dress deleted'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': f'Failed to delete dress: {str(e)}'}), 500

@dresses_bp.route('/company/<string:company_name>', methods=['GET'])
def get_dresses_by_company(company_name):
    try:
        dresses = Dress.query.filter_by(company=company_name, is_available=True).all()
        dresses_data = [dress.to_dict() for dress in dresses]
        return jsonify({'success': True, 'dresses': dresses_data, 'count': len(dresses_data)}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': f'Failed to fetch dresses: {str(e)}'}), 500

@dresses_bp.route('/category/<string:category>', methods=['GET'])
def get_dresses_by_category(category):
    try:
        dresses = Dress.query.filter_by(category=category, is_available=True).all()
        dresses_data = [dress.to_dict() for dress in dresses]
        return jsonify({'success': True, 'dresses': dresses_data, 'count': len(dresses_data)}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': f'Failed to fetch dresses: {str(e)}'}), 500

@dresses_bp.route('/search', methods=['GET'])
def search_dresses():
    try:
        query = request.args.get('q', '')
        category = request.args.get('category', '')
        min_price = request.args.get('min_price', type=float)
        max_price = request.args.get('max_price', type=float)
        company = request.args.get('company', '')
        
        dresses_query = Dress.query.filter_by(is_available=True)
        if query:
            dresses_query = dresses_query.filter((Dress.name.ilike(f'%{query}%')) | (Dress.description.ilike(f'%{query}%')))
        if category:
            dresses_query = dresses_query.filter_by(category=category)
        if min_price is not None:
            dresses_query = dresses_query.filter(Dress.price >= min_price)
        if max_price is not None:
            dresses_query = dresses_query.filter(Dress.price <= max_price)
        if company:
            dresses_query = dresses_query.filter_by(company=company)
        
        dresses = dresses_query.all()
        dresses_data = [dress.to_dict() for dress in dresses]
        return jsonify({'success': True, 'dresses': dresses_data, 'count': len(dresses_data)}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': f'Failed to search dresses: {str(e)}'}), 500

@dresses_bp.route('/popular', methods=['GET'])
def get_popular_dresses():
    """Get popular dresses based on sales"""
    try:
        limit = request.args.get('limit', type=int, default=50)
        
        query = text(f"""
            SELECT d.*,
                   COUNT(sp.id) as sales_count
            FROM dresses d
            LEFT JOIN sale_products sp ON d.id = sp.product_id
            WHERE d.is_available = 1
            GROUP BY d.id
            ORDER BY sales_count DESC
            LIMIT :limit
        """)
        
        result = db.session.execute(query, {'limit': limit}).fetchall()
        
        dresses_data = []
        for row in result:
            dress = Dress.query.get(row.id)
            if dress:
                dress_dict = dress.to_dict()
                dress_dict['sales_count'] = row.sales_count
                dress_dict['popularity_score'] = min(row.sales_count * 10, 100)
                dresses_data.append(dress_dict)
        
        return jsonify({
            'success': True,
            'dresses': dresses_data,
            'count': len(dresses_data)
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Failed to get popular dresses: {str(e)}'
        }), 500
