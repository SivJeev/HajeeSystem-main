from DB.Database import db
from sqlalchemy import text
import pandas as pd
import numpy as np
from datetime import datetime
import pickle
import os


def get_current_season():
    """Get current season based on month"""
    month = datetime.now().month
    if month in [12, 1, 2]:
        return 'Winter'
    elif month in [3, 4, 5]:
        return 'Spring'
    elif month in [6, 7, 8]:
        return 'Summer'
    else:
        return 'Autumn'


def get_seasonal_multiplier(season, dress_category):
    """Get seasonal multiplier for dress categories"""
    seasonal_boost = {
        'Summer': {'Casual': 1.5, 'Summer': 2.0, 'Beach Wear': 1.8},
        'Winter': {'Traditional': 1.7, 'Formal': 1.4, 'Winter': 2.0, 'Evening Wear': 1.3},
        'Spring': {'Evening Wear': 1.6, 'Party Wear': 1.5, 'Spring': 1.8},
        'Autumn': {'Traditional': 1.4, 'Formal': 1.3, 'Autumn': 1.5, 'Fall': 1.6}
    }
    return seasonal_boost.get(season, {}).get(dress_category, 1.0)


class CustomerSegmentationEngine:
    def __init__(self):
        self.customer_segments_cache = {}
        self.kmeans_model = None
        self.scaler = None
        self.load_kmeans_model()
    
    def load_kmeans_model(self):
        """Load trained K-Means model and scaler"""
        try:
            current_dir = os.path.dirname(os.path.abspath(__file__))
            project_root = os.path.abspath(os.path.join(current_dir, '..', '..'))
            
            kmeans_path = os.path.join(project_root, 'AI', 'kmeans_model.pkl')
            scaler_path = os.path.join(project_root, 'AI', 'scaler.pkl')
            
            if os.path.exists(kmeans_path) and os.path.exists(scaler_path):
                with open(kmeans_path, 'rb') as f:
                    self.kmeans_model = pickle.load(f)
                with open(scaler_path, 'rb') as f:
                    self.scaler = pickle.load(f)
                
            else:
                print("K-Means model files not found, using SQL-based segmentation only")
        except Exception as e:
            
            self.kmeans_model = None
            self.scaler = None
    
    def calculate_rfm_features(self, customer_id):
        """Calculate RFM features for a customer from database"""
        try:
            query = text("""
                SELECT 
                    c.id,
                    COALESCE(AVG(s.total / NULLIF(sp.quantity, 0)), 0) as Selling_Price,
                    COALESCE(AVG(sp.quantity), 0) as Quantity_Sold,
                    COALESCE(SUM(s.total), 0) as Total_Sales,
                    YEAR(CURDATE()) - YEAR(c.dob) as Customer_Age,
                    COALESCE(COUNT(DISTINCT s.id), 0) as Purchase_Frequency
                FROM customers c
                LEFT JOIN sales s ON c.id = s.user_id
                LEFT JOIN sale_products sp ON s.id = sp.sale_id
                WHERE c.id = :customer_id
                GROUP BY c.id, c.dob
            """)
            
            result = db.session.execute(query, {'customer_id': customer_id}).fetchone()
            
            if result:
                features = pd.DataFrame({
                    'Selling_Price': [float(result.Selling_Price)],
                    'Quantity_Sold': [float(result.Quantity_Sold)],
                    'Total_Sales': [float(result.Total_Sales)],
                    'Customer_Age': [int(result.Customer_Age)],
                    'Purchase_Frequency': [int(result.Purchase_Frequency)]
                })
                return features
            return None
            
        except Exception as e:
            
            return None
    
    def predict_customer_segment(self, customer_id):
        """Predict which cluster/segment a customer belongs to"""
        if self.kmeans_model is None or self.scaler is None:
            return None
        
        try:
            features = self.calculate_rfm_features(customer_id)
            if features is None:
                return None
            
            features_scaled = self.scaler.transform(features)
            cluster = self.kmeans_model.predict(features_scaled)[0]
            centroid = self.kmeans_model.cluster_centers_[cluster]
            
            return {
                'cluster_id': int(cluster),
                'centroid': centroid.tolist(),
                'customer_features': features.to_dict('records')[0]
            }
            
        except Exception as e:
            
            return None
    
    def interpret_cluster(self, segment_info):
        """Convert cluster centroids to business segments"""
        features = segment_info['customer_features']
        
        total_sales = features['Total_Sales']
        frequency = features['Purchase_Frequency']
        
        if total_sales > 5000 and frequency >= 5:
            return 'VIP Customers'
        elif total_sales > 3000 and frequency >= 3:
            return 'High Value Customers'
        elif frequency >= 5:
            return 'Frequent Buyers'
        elif total_sales > 2000:
            return 'High Spenders'
        elif frequency <= 1 and total_sales < 1000:
            return 'At-Risk/Low Value'
        else:
            return 'Regular Customers'
    
    def find_customers_in_cluster(self, cluster_id, exclude_customer_id, limit=100):
        """Find all customers in the same K-Means cluster"""
        try:
            if self.kmeans_model is None or self.scaler is None:
                return []
            
            query = text("""
                SELECT 
                    c.id,
                    c.gender,
                    YEAR(CURDATE()) - YEAR(c.dob) as calculated_age,
                    COALESCE(AVG(s.total / NULLIF(sp.quantity, 0)), 0) as avg_price,
                    COALESCE(AVG(sp.quantity), 0) as avg_quantity,
                    COALESCE(SUM(s.total), 0) as total_sales,
                    COALESCE(COUNT(DISTINCT s.id), 0) as purchase_count
                FROM customers c
                LEFT JOIN sales s ON c.id = s.user_id
                LEFT JOIN sale_products sp ON s.id = sp.sale_id
                WHERE c.id != :customer_id
                GROUP BY c.id, c.gender, c.dob
                HAVING purchase_count > 0
                LIMIT 500
            """)
            
            result = db.session.execute(query, {'customer_id': exclude_customer_id}).fetchall()
            
            cluster_customers = []
            for row in result:
                features = pd.DataFrame({
                    'Selling_Price': [float(row.avg_price)],
                    'Quantity_Sold': [float(row.avg_quantity)],
                    'Total_Sales': [float(row.total_sales)],
                    'Customer_Age': [int(row.calculated_age)],
                    'Purchase_Frequency': [int(row.purchase_count)]
                })
                
                features_scaled = self.scaler.transform(features)
                pred_cluster = self.kmeans_model.predict(features_scaled)[0]
                
                if pred_cluster == cluster_id:
                    cluster_customers.append({
                        'id': row.id,
                        'age': row.calculated_age,
                        'gender': row.gender,
                        'purchase_count': row.purchase_count,
                        'avg_spent': float(row.avg_price),
                        'total_sales': float(row.total_sales)
                    })
                
                if len(cluster_customers) >= limit:
                    break
            
            return cluster_customers
            
        except Exception as e:
            return []
    
    def find_similar_customers(self, customer_features, limit=100):
        """Find customers with similar demographics and purchase patterns"""
        try:
            age = customer_features.get('age', 25)
            gender = customer_features.get('gender', 'Male')
            is_new = customer_features.get('is_new_customer', True)
            customer_id = customer_features.get('customer_id')
            
            if is_new:
                query = text("""
                    SELECT DISTINCT 
                        c.id, c.gender, 
                        YEAR(CURDATE()) - YEAR(c.dob) as calculated_age,
                        COUNT(DISTINCT s.id) as purchase_count,
                        AVG(s.total) as avg_order_value,
                        SUM(sp.quantity) as total_items_bought,
                        GROUP_CONCAT(DISTINCT d.category) as categories_bought
                    FROM customers c
                    INNER JOIN sales s ON c.id = s.user_id
                    INNER JOIN sale_products sp ON s.id = sp.sale_id
                    INNER JOIN dresses d ON sp.product_id = d.id
                    WHERE c.gender = :gender
                    AND ABS((YEAR(CURDATE()) - YEAR(c.dob)) - :age) <= 7
                    AND (:customer_id IS NULL OR c.id != :customer_id)
                    GROUP BY c.id, c.gender, c.dob
                    HAVING purchase_count BETWEEN 1 AND 3
                    ORDER BY ABS(calculated_age - :age) ASC, purchase_count DESC
                    LIMIT :limit
                """)
            else:
                query = text("""
                    SELECT DISTINCT 
                        c.id, c.gender,
                        YEAR(CURDATE()) - YEAR(c.dob) as calculated_age,
                        COUNT(DISTINCT s.id) as purchase_count,
                        AVG(s.total) as avg_order_value,
                        SUM(sp.quantity) as total_items_bought,
                        GROUP_CONCAT(DISTINCT d.category) as categories_bought
                    FROM customers c
                    INNER JOIN sales s ON c.id = s.user_id
                    INNER JOIN sale_products sp ON s.id = sp.sale_id
                    INNER JOIN dresses d ON sp.product_id = d.id
                    WHERE c.gender = :gender
                    AND ABS((YEAR(CURDATE()) - YEAR(c.dob)) - :age) <= 7
                    AND c.id != :customer_id
                    GROUP BY c.id, c.gender, c.dob
                    HAVING purchase_count >= 2
                    ORDER BY purchase_count DESC, ABS(calculated_age - :age) ASC
                    LIMIT :limit
                """)
            
            result = db.session.execute(query, {
                'gender': gender,
                'age': age,
                'customer_id': customer_id if customer_id else None,
                'limit': limit
            }).fetchall()
            
            similar_customers = []
            for row in result:
                similar_customers.append({
                    'id': row.id,
                    'age': row.calculated_age,
                    'gender': row.gender,
                    'purchase_count': row.purchase_count,
                    'avg_spent': float(row.avg_order_value) if row.avg_order_value else 0,
                    'total_items': row.total_items_bought,
                    'preferred_categories': row.categories_bought.split(',') if row.categories_bought else []
                })
            
            return similar_customers
            
        except Exception as e:
            import traceback
            traceback.print_exc()
            return []
    
    def get_segment_purchase_patterns(self, similar_customers):
        """Analyze what similar customers have purchased"""
        try:
            if not similar_customers:
                return {}
            
            customer_ids = [c['id'] for c in similar_customers]
            customer_ids_str = ','.join([str(id) for id in customer_ids])
            
            query = text(f"""
                SELECT 
                    d.category, d.id as dress_id, d.name as dress_name, d.price,
                    COUNT(DISTINCT sp.id) as purchase_count,
                    COUNT(DISTINCT s.user_id) as unique_customers,
                    AVG(d.price) as avg_price,
                    SUM(sp.quantity) as total_quantity
                FROM dresses d
                INNER JOIN sale_products sp ON d.id = sp.product_id
                INNER JOIN sales s ON sp.sale_id = s.id
                WHERE s.user_id IN ({customer_ids_str})
                AND d.is_available = 1
                AND d.stock_quantity > 0
                GROUP BY d.category, d.id, d.name, d.price
                ORDER BY purchase_count DESC, unique_customers DESC
                LIMIT 50
            """)
            
            result = db.session.execute(query).fetchall()
            
            patterns = {
                'top_categories': [],
                'top_dresses': [],
                'avg_purchase_price': 0,
                'total_purchases': 0
            }
            
            total_price = 0
            total_purchases = 0
            category_stats = {}
            
            for row in result:
                dress_data = {
                    'dress_id': row.dress_id,
                    'dress_name': row.dress_name,
                    'category': row.category,
                    'price': float(row.price),
                    'purchase_count': row.purchase_count,
                    'unique_customers': row.unique_customers
                }
                patterns['top_dresses'].append(dress_data)
                
                if row.category not in category_stats:
                    category_stats[row.category] = {
                        'category': row.category,
                        'purchase_count': 0,
                        'unique_customers': 0,
                        'total_revenue': 0
                    }
                
                category_stats[row.category]['purchase_count'] += row.purchase_count
                category_stats[row.category]['unique_customers'] += row.unique_customers
                category_stats[row.category]['total_revenue'] += float(row.price) * row.purchase_count
                
                total_price += float(row.price) * row.purchase_count
                total_purchases += row.purchase_count
            
            for cat, stats in category_stats.items():
                stats['avg_price'] = stats['total_revenue'] / stats['purchase_count'] if stats['purchase_count'] > 0 else 0
                patterns['top_categories'].append(stats)
            
            patterns['top_categories'] = sorted(patterns['top_categories'], 
                                               key=lambda x: x['purchase_count'], 
                                               reverse=True)
            
            if total_purchases > 0:
                patterns['avg_purchase_price'] = total_price / total_purchases
            patterns['total_purchases'] = total_purchases
            
            return patterns
            
        except Exception as e:
            import traceback
            traceback.print_exc()
            return {}
    
    def get_demographic_categories(self, age, gender):
        """Get categories based on age and gender"""
        if gender.lower() == 'female':
            if age < 20:
                return ['Casual', 'Summer', 'Spring']
            elif age < 28:
                return ['Casual', 'Party Wear', 'Evening Wear', 'Summer']
            elif age < 40:
                return ['Evening Wear', 'Traditional', 'Casual', 'Formal']
            elif age < 55:
                return ['Traditional', 'Formal', 'Evening Wear']
            else:
                return ['Traditional', 'Classic', 'Formal']
        else:
            if age < 20:
                return ['Casual', 'Sports Wear', 'Summer']
            elif age < 28:
                return ['Casual', 'Formal', 'Sports Wear']
            elif age < 40:
                return ['Formal', 'Casual', 'Traditional']
            elif age < 55:
                return ['Traditional', 'Formal', 'Business']
            else:
                return ['Traditional', 'Classic', 'Formal']
    
    def calculate_segment_scores(self, dresses_df, customer_features, segment_patterns):
        """Calculate scores based on segment data"""
        if dresses_df.empty:
            return dresses_df
        
        dresses_df['price'] = dresses_df['price'].astype(float)
        dresses_df['recommendation_score'] = 0.0
        
        current_season = get_current_season()
        budget = float(customer_features.get('budget', 10000))
        
        max_segment_pop = dresses_df['segment_popularity'].max()
        if max_segment_pop > 0:
            dresses_df['segment_score'] = (dresses_df['segment_popularity'] / max_segment_pop) * 35
        else:
            dresses_df['segment_score'] = 0
        dresses_df['recommendation_score'] += dresses_df['segment_score']
        
        avg_segment_price = float(segment_patterns.get('avg_purchase_price', budget))
        if avg_segment_price > 0:
            price_diff = np.abs(dresses_df['price'] - avg_segment_price) / avg_segment_price
            dresses_df['price_score'] = (1 - price_diff.clip(upper=1)) * 25
        else:
            dresses_df['price_score'] = np.where(dresses_df['price'] <= budget, 25, 0)
        dresses_df['recommendation_score'] += dresses_df['price_score']
        
        max_segment_customers = dresses_df['segment_customers'].max()
        if max_segment_customers > 0:
            dresses_df['customer_score'] = (dresses_df['segment_customers'] / max_segment_customers) * 20
        else:
            dresses_df['customer_score'] = 0
        dresses_df['recommendation_score'] += dresses_df['customer_score']
        
        dresses_df['season_score'] = dresses_df.apply(
            lambda row: get_seasonal_multiplier(current_season, row['category']) * 10,
            axis=1
        )
        dresses_df['recommendation_score'] += dresses_df['season_score']
        
        dresses_df['stock_score'] = np.where(
            dresses_df['stock_quantity'] >= 5, 10,
            np.where(dresses_df['stock_quantity'] >= 3, 7,
                    np.where(dresses_df['stock_quantity'] >= 1, 5, 0))
        )
        dresses_df['recommendation_score'] += dresses_df['stock_score']
        
        dresses_df = dresses_df.sort_values('recommendation_score', ascending=False)
        
        max_score = dresses_df['recommendation_score'].max()
        if max_score > 0:
            dresses_df['recommendation_score'] = (dresses_df['recommendation_score'] / max_score) * 100
        
        return dresses_df
    
    def recommend_for_segment(self, customer_features, limit=100):
        """Get recommendations based on customer segment (K-Means enhanced)"""
        try:
            customer_id = customer_features.get('customer_id')
            age = customer_features.get('age', 25)
            gender = customer_features.get('gender', 'Male')
            budget = customer_features.get('budget', 10000)
            
            segment_info = None
            if customer_id and self.kmeans_model is not None:
                segment_info = self.predict_customer_segment(customer_id)
            
            if segment_info:
                cluster_id = segment_info['cluster_id']
                similar_customers = self.find_customers_in_cluster(cluster_id, customer_id, limit=100)
                
                if not similar_customers:
                    similar_customers = self.find_similar_customers(customer_features)
            else:
                similar_customers = self.find_similar_customers(customer_features)
            
            if not similar_customers:
                return self.get_fallback_recommendations(customer_features, limit)
            
            segment_patterns = self.get_segment_purchase_patterns(similar_customers)
            
            if segment_info:
                segment_patterns['cluster_id'] = segment_info['cluster_id']
                segment_patterns['cluster_profile'] = self.interpret_cluster(segment_info)
                segment_patterns['rfm_features'] = segment_info['customer_features']
            
            preferred_categories = []
            if segment_patterns.get('top_categories'):
                preferred_categories = [cat['category'] for cat in segment_patterns['top_categories'][:5]]
            
            if not preferred_categories:
                preferred_categories = self.get_demographic_categories(age, gender)
            
            already_bought = set()
            if customer_id:
                bought_query = text("""
                    SELECT DISTINCT sp.product_id
                    FROM sale_products sp
                    INNER JOIN sales s ON sp.sale_id = s.id
                    WHERE s.user_id = :customer_id
                """)
                bought_result = db.session.execute(bought_query, {'customer_id': customer_id}).fetchall()
                already_bought = {str(row.product_id) for row in bought_result}
            
            categories_str = ','.join([f"'{cat}'" for cat in preferred_categories])
            
            query = text(f"""
                SELECT 
                    d.*,
                    COALESCE((
                        SELECT COUNT(DISTINCT sp.id)
                        FROM sale_products sp
                        INNER JOIN sales s ON sp.sale_id = s.id
                        WHERE sp.product_id = d.id
                        AND s.user_id IN (
                            SELECT c2.id FROM customers c2
                            WHERE c2.gender = :gender
                            AND ABS((YEAR(CURDATE()) - YEAR(c2.dob)) - :age) <= 7
                        )
                    ), 0) as segment_popularity,
                    COALESCE((
                        SELECT COUNT(DISTINCT s.user_id)
                        FROM sale_products sp2
                        INNER JOIN sales s ON sp2.sale_id = s.id
                        WHERE sp2.product_id = d.id
                        AND s.user_id IN (
                            SELECT c3.id FROM customers c3
                            WHERE c3.gender = :gender
                            AND ABS((YEAR(CURDATE()) - YEAR(c3.dob)) - :age) <= 7
                        )
                    ), 0) as segment_customers
                FROM dresses d
                WHERE d.is_available = 1
                AND d.stock_quantity > 0
                AND d.price <= :budget * 1.3
                AND d.category IN ({categories_str})
                ORDER BY segment_popularity DESC, d.created_at DESC
                LIMIT :limit
            """)
            
            result = db.session.execute(query, {
                'gender': gender,
                'age': age,
                'budget': budget,
                'limit': limit * 2
            }).fetchall()
            
            all_dresses = [dict(row._mapping) for row in result]
            filtered_dresses = [d for d in all_dresses if str(d['id']) not in already_bought]
            
            df = pd.DataFrame(filtered_dresses)
            
            if df.empty:
                return self.get_fallback_recommendations(customer_features, limit)
            
            df = self.calculate_segment_scores(df, customer_features, segment_patterns)
            df = df.head(limit)
            
            return df, segment_patterns
            
        except Exception as e:
            import traceback
            traceback.print_exc()
            return pd.DataFrame(), {}
    
    def get_fallback_recommendations(self, customer_features, limit):
        """Fallback recommendations"""
        try:
            age = customer_features.get('age', 25)
            gender = customer_features.get('gender', 'Male')
            budget = customer_features.get('budget', 10000)
            customer_id = customer_features.get('customer_id')
            
            categories = self.get_demographic_categories(age, gender)
            categories_str = ','.join([f"'{cat}'" for cat in categories])
            
            exclude_clause = ""
            if customer_id:
                exclude_clause = f"""
                AND d.id NOT IN (
                    SELECT sp.product_id 
                    FROM sale_products sp
                    INNER JOIN sales s ON sp.sale_id = s.id
                    WHERE s.user_id = {customer_id}
                )
                """
            
            query = text(f"""
                SELECT d.*,
                       COALESCE(COUNT(sp.id), 0) as popularity,
                       COALESCE(COUNT(DISTINCT s.user_id), 0) as unique_buyers,
                       0 as segment_popularity,
                       0 as segment_customers
                FROM dresses d
                LEFT JOIN sale_products sp ON d.id = sp.product_id
                LEFT JOIN sales s ON sp.sale_id = s.id
                WHERE d.is_available = 1
                AND d.stock_quantity > 0
                AND d.price <= :budget * 1.2
                AND d.category IN ({categories_str})
                {exclude_clause}
                GROUP BY d.id
                ORDER BY popularity DESC, d.created_at DESC
                LIMIT :limit
            """)
            
            result = db.session.execute(query, {
                'budget': budget,
                'limit': limit
            }).fetchall()
            
            df = pd.DataFrame([dict(row._mapping) for row in result])
            
            if not df.empty:
                max_pop = df['popularity'].max()
                if max_pop > 0:
                    df['recommendation_score'] = (df['popularity'] / max_pop) * 100
                else:
                    df['recommendation_score'] = 50.0
            
            return df, {
                'recommendation_engine': 'demographic_fallback',
                'similar_customers_count': 0,
                'fallback_used': True
            }
            
        except Exception as e:
            import traceback
            traceback.print_exc()
            return pd.DataFrame(), {}
