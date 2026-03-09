import pickle
import os
from .SegmentationEngine import CustomerSegmentationEngine


class RandomForestRecommender:
    def __init__(self):
        self.model = None
        self.encoders = None
        self.feature_names = None
        self.load_existing_model()
        self.segmentation_engine = CustomerSegmentationEngine()
    
    def load_existing_model(self):
        """Load existing Random Forest model if available"""
        try:
            current_dir = os.path.dirname(os.path.abspath(__file__))
            project_root = os.path.abspath(os.path.join(current_dir, '..', '..'))
            
            model_path = os.path.join(project_root, 'AI', 'random_forest_ultrafast_model.pkl')
            
            if not os.path.exists(model_path):
                print("Random Forest model not found. Using segmentation engine only.")
                return
            
            with open(model_path, 'rb') as f:
                self.model = pickle.load(f)
            
            self.is_classifier = hasattr(self.model, 'predict_proba')
            
            
        except Exception as e:
           
            self.model = None
    
    def get_customer_segment_recommendations(self, customer_features, limit=100):
        """Get recommendations using K-Means enhanced customer segmentation"""
        try:
            segment_recommendations, segment_patterns = self.segmentation_engine.recommend_for_segment(
                customer_features, limit
            )
            
            if segment_recommendations.empty:
                return self.segmentation_engine.get_fallback_recommendations(customer_features, limit)
            
            segment_insights = {
                'similar_customers_count': len(self.segmentation_engine.find_similar_customers(customer_features, limit=50)),
                'segment_patterns': segment_patterns,
                'recommendation_engine': 'kmeans_segmentation' if segment_patterns.get('cluster_id') is not None else 'demographic_segmentation',
                'rf_enhanced': self.model is not None,
                'total_recommendations': len(segment_recommendations),
                'kmeans_enabled': self.segmentation_engine.kmeans_model is not None
            }
            
            if segment_patterns.get('cluster_id') is not None:
                segment_insights['cluster_id'] = segment_patterns['cluster_id']
                segment_insights['cluster_profile'] = segment_patterns.get('cluster_profile', 'Unknown')
                segment_insights['rfm_features'] = segment_patterns.get('rfm_features', {})
            
            return segment_recommendations, segment_insights
            
        except Exception as e:
            import traceback
            traceback.print_exc()
            return self.segmentation_engine.get_fallback_recommendations(customer_features, limit)
    
    def get_cluster_analysis(self, customer_id):
        """Get detailed cluster analysis for a customer"""
        try:
            if self.segmentation_engine.kmeans_model is None:
                return {
                    'success': False,
                    'message': 'K-Means model not available'
                }
            
            segment_info = self.segmentation_engine.predict_customer_segment(customer_id)
            
            if segment_info is None:
                return {
                    'success': False,
                    'message': 'Could not predict customer segment'
                }
            
            cluster_profile = self.segmentation_engine.interpret_cluster(segment_info)
            
            return {
                'success': True,
                'cluster_id': segment_info['cluster_id'],
                'cluster_profile': cluster_profile,
                'rfm_features': segment_info['customer_features'],
                'cluster_centroid': segment_info['centroid']
            }
            
        except Exception as e:
            return {
                'success': False,
                'message': f'Error analyzing cluster: {str(e)}'
            }
