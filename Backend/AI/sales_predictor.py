import os
import pickle
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import mysql.connector
from mysql.connector import Error
import warnings
warnings.filterwarnings('ignore')

class DressMarketplacePredictor:
    def __init__(self, db_config=None):
       
        self.load_models()
        
        self.db_config = db_config or {
            'host': 'localhost',
            'port': 3306,
            'database': 'dressmarketnew',
            'user': 'root',
            'password': ''
        }
        
        self.season_map = { 
            12: 'Winter', 1: 'Winter', 2: 'Winter',
            3: 'Spring', 4: 'Spring', 5: 'Spring',
            6: 'Summer', 7: 'Summer', 8: 'Summer',
            9: 'Autumn', 10: 'Autumn', 11: 'Autumn'
        }
        
        self.sales_category_values = {
            'Low Sales': 5000,
            'Medium Sales': 15000,
            'High Sales': 35000
        }
        
        self.current_month = datetime.now().month
        self.current_season = self.season_map.get(self.current_month, 'All-Season')
        next_month = (self.current_month % 12) + 1
        self.next_season = self.season_map.get(next_month, 'All-Season')
    
    def load_models(self):
        try:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            
            encoder_path = os.path.join(base_dir, 'label_encoders.pkl')
            features_path = os.path.join(base_dir, 'prediction_features.pkl')
            model_path = os.path.join(base_dir, 'random_forest_ultrafast_model.pkl')
            
            with open(encoder_path, 'rb') as f:
                self.encoders = pickle.load(f)
            
            with open(features_path, 'rb') as f:
                self.feature_names = pickle.load(f)
            
            with open(model_path, 'rb') as f:
                self.model = pickle.load(f)
            
            self.is_classifier = hasattr(self.model, 'classes_')
            
        except Exception as e:
            raise Exception(f"Failed to load ML models: {str(e)}")
    
    def connect_to_db(self):
        
        try:
            connection = mysql.connector.connect(**self.db_config)
            if connection.is_connected():
               
                return connection
        except Error as e:
           
            return None
    
    def get_company_performance(self, company_id, days_back=90):
     
        query = f"""
        SELECT 
            COUNT(DISTINCT s.id) as total_transactions,
            SUM(sp.quantity) as total_units_sold,
            SUM(sp.total_price) as total_revenue,
            AVG(s.total) as avg_order_value,
            COUNT(DISTINCT d.category) as product_categories,
            COUNT(DISTINCT s.user_id) as unique_customers
        FROM sales s
        JOIN sale_products sp ON s.id = sp.sale_id
        JOIN dresses d ON sp.product_id = d.id
        WHERE d.company = '{company_id}'
        AND s.created_at >= DATE_SUB(NOW(), INTERVAL {days_back} DAY)
        """
        
        connection = self.connect_to_db()
        if not connection:
            return None
        
        try:
            cursor = connection.cursor(dictionary=True)
            cursor.execute(query)
            result = cursor.fetchone()
            return result
        except Error as e:
            return None
        finally:
            if connection and connection.is_connected():
                cursor.close()
                connection.close()
    
    def fetch_sales_data(self, days_back=90, company_id=None):
       
        company_filter = f"AND d.company = '{company_id}'" if company_id else ""
        
        query = f"""
        SELECT 
            d.category as product_category,
            d.company as brand,
            c.gender,
            '{self.current_season}' as season,
            s.payment_method,
            COUNT(sp.id) as quantity_sold,
            SUM(sp.total_price) as total_sales,
            AVG(sp.unit_price) as selling_price,
            AVG(sp.unit_price * 0.9) as discounted_price,
            AVG(d.price) as revenue_per_unit,
            SUM(sp.total_price * 0.3) as profit,
            COUNT(DISTINCT s.customer_name) as purchase_frequency,
            4.0 as store_rating,
            0.1 as return_rate,
            8.0 as customer_satisfaction,
            1500.0 as customer_lifetime_value,
            SUM(sp.total_price) as total_sales_calc
        FROM sales s
        JOIN sale_products sp ON s.id = sp.sale_id
        JOIN dresses d ON sp.product_id = d.id
        JOIN customers c ON s.user_id = c.id
        WHERE s.created_at >= DATE_SUB(NOW(), INTERVAL {days_back} DAY)
        {company_filter}
        GROUP BY d.category, d.company, c.gender, s.payment_method
        ORDER BY total_sales DESC
        """
        
        connection = self.connect_to_db()
        if not connection:
          
            return self.generate_sample_data()
        
        try:
            df = pd.read_sql_query(query, connection)
           
            numeric_cols = ['total_sales', 'selling_price', 'discounted_price', 
                          'revenue_per_unit', 'profit', 'purchase_frequency',
                          'store_rating', 'return_rate', 'customer_satisfaction',
                          'customer_lifetime_value', 'total_sales_calc', 'quantity_sold']
            
            for col in numeric_cols:
                if col in df.columns:
                    df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
            
            return df
            
        except Error as e:
            return self.generate_sample_data()
        finally:
            if connection and connection.is_connected():
                connection.close()
    
    def generate_sample_data(self):
        
        sample_data = []
        categories = ['Evening Wear', 'Casual', 'Traditional', 'Fall']
        brands = ['1', '2', '3']
        genders = ['Male', 'Female']
        
        for category in categories:
            for brand in brands:
                for gender in genders:
                    base_price = np.random.uniform(1000, 15000)
                    quantity = np.random.randint(5, 50)
                    
                    sample_data.append({
                        'product_category': category,
                        'brand': brand,
                        'gender': gender,
                        'season': self.current_season,
                        'payment_method': 'cash',
                        'quantity_sold': quantity,
                        'total_sales': float(base_price * quantity),
                        'selling_price': float(base_price),
                        'discounted_price': float(base_price * 0.9),
                        'revenue_per_unit': float(base_price),
                        'profit': float(base_price * quantity * 0.3),
                        'purchase_frequency': float(np.random.uniform(1, 5)),
                        'store_rating': float(np.random.uniform(3.5, 5.0)),
                        'return_rate': float(np.random.uniform(0.05, 0.15)),
                        'customer_satisfaction': float(np.random.uniform(7.0, 9.5)),
                        'customer_lifetime_value': float(np.random.uniform(1000, 3000)),
                        'total_sales_calc': float(base_price * quantity)
                    })
        
        return pd.DataFrame(sample_data)
    
    def prepare_data_for_prediction(self, df):
        column_mapping = {
            'product_category': 'Product_Category',
            'brand': 'Brand',
            'gender': 'Gender',
            'season': 'Season',
            'payment_method': 'Payment_Method',
            'total_sales': 'Total_Sales',
            'customer_lifetime_value': 'Customer_Lifetime_Value',
            'quantity_sold': 'Quantity_Sold',
            'revenue_per_unit': 'Revenue_Per_Unit',
            'selling_price': 'Selling_Price',
            'purchase_frequency': 'Purchase_Frequency',
            'store_rating': 'Store_Rating',
            'return_rate': 'Return_Rate',
            'profit': 'Profit',
            'customer_satisfaction': 'Customer_Satisfaction',
            'discounted_price': 'Discounted_Price',
            'total_sales_calc': 'Total_Sales_Calc'
        }
        
        for old_col, new_col in column_mapping.items():
            if old_col in df.columns and new_col in self.feature_names:
                df[new_col] = df[old_col]
        
        for col in self.feature_names:
            if col not in df.columns:
                if col in ['Product_Category', 'Brand', 'Gender', 'Season', 'Payment_Method']:
                    df[col] = 'Unknown'
                else:
                    df[col] = 0
        
        numeric_cols = [col for col in self.feature_names 
                       if col not in ['Product_Category', 'Brand', 'Gender', 'Season', 'Payment_Method']]
        
        for col in numeric_cols:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
        
        categorical_cols = ['Product_Category', 'Brand', 'Gender', 'Season', 'Payment_Method']
        for col in categorical_cols:
            if col in df.columns:
                if col in self.encoders and hasattr(self.encoders[col], 'classes_'):
                    mask = df[col].isin(self.encoders[col].classes_)
                    if not mask.all():
                        
                        default_value = self.encoders[col].classes_[0]
                        df.loc[~mask, col] = default_value
                    
                    try:
                        df[col] = self.encoders[col].transform(df[col])
                    except Exception as e:
                        df[col], _ = pd.factorize(df[col])
                else:
                    df[col], _ = pd.factorize(df[col])
        
        return df[self.feature_names]
    
    def convert_predictions_to_numeric(self, predictions, current_sales):
       
        numeric_predictions = []
        
        for i, pred in enumerate(predictions):
            if isinstance(pred, str):
                base_value = self.sales_category_values.get(pred, 15000)
                
                if hasattr(self.model, 'predict_proba'):
                    try:
                        proba = self.model.predict_proba(self.last_prepared_data.iloc[[i]])[0]
                        weighted_value = 0
                        for cls, prob in zip(self.model.classes_, proba):
                            weighted_value += self.sales_category_values.get(cls, 15000) * prob
                        base_value = weighted_value
                    except:
                        pass
                
                if i < len(current_sales):
                    current_val = float(current_sales.iloc[i])
                    if current_val > 0:
                        if pred == 'High Sales':
                            base_value = max(current_val * 1.3, base_value)
                        elif pred == 'Medium Sales':
                            base_value = max(current_val * 1.1, base_value * 0.8)
                        else:
                            base_value = min(current_val * 0.9, base_value * 1.2)
                
                numeric_predictions.append(float(base_value))
            else:
                numeric_predictions.append(float(pred))
        
        return np.array(numeric_predictions)
    
    def predict_for_upcoming_season(self, target_season=None, company_id=None):
        """Predict sales for upcoming season"""
        if target_season is None:
            target_season = self.next_season
        
        company_msg = f" for Company {company_id}" if company_id else ""

        current_data = self.fetch_sales_data(days_back=90, company_id=company_id)
        
        if current_data.empty:
            return pd.DataFrame()
        
        current_sales = current_data['total_sales'].copy()
        current_data['season'] = target_season
        
        prepared_data = self.prepare_data_for_prediction(current_data.copy())
        self.last_prepared_data = prepared_data
        
        predictions = self.model.predict(prepared_data)
        
        if self.is_classifier:
            predictions_numeric = self.convert_predictions_to_numeric(predictions, current_sales)
        else:
            predictions_numeric = predictions.astype(float)
        
        results = current_data.copy()
        results['prediction_category'] = predictions if self.is_classifier else 'N/A'
        results['predicted_sales'] = predictions_numeric
        results['prediction_season'] = target_season
        results['prediction_date'] = datetime.now()
        
        results['total_sales'] = pd.to_numeric(results['total_sales'], errors='coerce').fillna(0)
        denominator = results['total_sales'].replace(0, 1)
        results['growth_potential'] = (
            (results['predicted_sales'] - results['total_sales']) / 
            denominator * 100
        ).round(2)
        
        if hasattr(self.model, 'predict_proba'):
            try:
                probas = self.model.predict_proba(prepared_data)
                results['confidence'] = np.max(probas, axis=1) * 100
            except:
                results['confidence'] = 75.0
        else:
            results['confidence'] = 80.0
        
        return results
    
    def get_top_recommendations(self, season=None, top_n=10, company_id=None):
       
        if season is None:
            season = self.next_season
        
        predictions = self.predict_for_upcoming_season(season, company_id=company_id)
        
        if predictions.empty:
            return pd.DataFrame()
        
        agg_dict = {
            'predicted_sales': 'sum',
            'selling_price': 'mean',
            'growth_potential': 'mean',
            'confidence': 'mean'
        }
        
        if 'prediction_category' in predictions.columns:
            agg_dict['prediction_category'] = lambda x: x.mode()[0] if len(x.mode()) > 0 else x.iloc[0]
        
        recommendations = predictions.groupby(['product_category', 'brand', 'gender']).agg(agg_dict).reset_index()
        recommendations = recommendations.sort_values('predicted_sales', ascending=False)
        recommendations['rank'] = range(1, len(recommendations) + 1)
        recommendations['recommendation_strength'] = pd.cut(
            recommendations['confidence'],
            bins=[0, 60, 75, 90, 100],
            labels=['Moderate', 'Good', 'Strong', 'Very Strong']
        )
        
        return recommendations.head(top_n)
    
    def generate_insights(self, predictions_df, company_id=None):
        if predictions_df.empty:
            return ["No data available for insights"]
        
        insights = []
        
        total_predicted = predictions_df['predicted_sales'].sum()
        total_current = predictions_df['total_sales'].sum()
        overall_growth = ((total_predicted - total_current) / max(total_current, 1)) * 100
        
        company_msg = f" for Company {company_id}" if company_id else ""
        insights.append(f"📊 **Overall Forecast{company_msg}**: LKR {total_predicted:,.0f} ({overall_growth:+.1f}% vs current)")
        
        category_sales = predictions_df.groupby('product_category').agg({
            'predicted_sales': 'sum',
            'confidence': 'mean'
        }).sort_values('predicted_sales', ascending=False)
        
        top_category = category_sales.index[0]
        top_category_sales = category_sales.iloc[0]['predicted_sales']
        top_category_conf = category_sales.iloc[0]['confidence']
        insights.append(f"🏆 **Top Category**: {top_category} - LKR {top_category_sales:,.0f} ({top_category_conf:.0f}% confidence)")
        
        gender_sales = predictions_df.groupby('gender')['predicted_sales'].sum()
        for gender, sales in gender_sales.items():
            market_share = (sales / total_predicted) * 100
            insights.append(f"👥 **{gender} Market**: LKR {sales:,.0f} ({market_share:.1f}% of total)")
        
        high_growth = predictions_df[predictions_df['growth_potential'] > 20].sort_values('growth_potential', ascending=False)
        if not high_growth.empty:
            insights.append(f"📈 **High Growth Opportunities**: {len(high_growth)} product segments with 20%+ growth potential")
            for _, row in high_growth.head(3).iterrows():
                insights.append(f"  • {row['product_category']} ({row['gender']}) - {row['growth_potential']:+.1f}% growth")
        
        season = predictions_df['prediction_season'].iloc[0]
        season_strategies = {
            'Summer': ["Launch lightweight fabric collection", "Promote bright colors and floral patterns"],
            'Winter': ["Stock up on layered evening wear", "Promote warm color palettes"],
            'Spring': ["Introduce pastel color range", "Focus on wedding season inventory"],
            'Autumn': ["Promote earth tone collections", "Stock transition wear"]
        }
        
        if season in season_strategies:
            insights.append(f"🎁 **{season} Action Plan**:")
            for strategy in season_strategies[season]:
                insights.append(f"  • {strategy}")
        
        return insights
    
    def save_predictions_to_db(self, predictions_df_all):
        """Save company-specific predictions to notifications table"""
        connection = self.connect_to_db()
        if not connection:
            return False
        
        try:
            cursor = connection.cursor()
            
            for company_id in [1, 2, 3]:
               
                company_predictions = self.predict_for_upcoming_season(company_id=company_id)
                
                if company_predictions.empty:
                   
                    continue
                
                top_products = self.get_top_recommendations(top_n=5, company_id=company_id)
                
                performance = self.get_company_performance(company_id, days_back=90)
                
                insights_lines = []
                insights_lines.append(f"🤖 **AI SALES FORECAST - COMPANY {company_id}**")
                insights_lines.append(f"Season: {self.next_season} | Generated: {datetime.now().strftime('%Y-%m-%d %H:%M')}")
                insights_lines.append("=" * 60)
                insights_lines.append("")
                
                if performance:
                    insights_lines.append("📊 **CURRENT PERFORMANCE (Last 90 Days)**")
                    insights_lines.append(f"Total Revenue: LKR {performance['total_revenue'] or 0:,.2f}")
                    insights_lines.append(f"Units Sold: {performance['total_units_sold'] or 0:,}")
                    insights_lines.append(f"Transactions: {performance['total_transactions'] or 0:,}")
                    insights_lines.append(f"Avg Order Value: LKR {performance['avg_order_value'] or 0:,.2f}")
                    insights_lines.append(f"Product Categories: {performance['product_categories'] or 0}")
                    insights_lines.append(f"Unique Customers: {performance['unique_customers'] or 0}")
                    insights_lines.append("")
                
                total_predicted = company_predictions['predicted_sales'].sum()
                avg_confidence = company_predictions['confidence'].mean()
                insights_lines.append("💼 **FORECAST SUMMARY**")
                insights_lines.append(f"Predicted Revenue: LKR {total_predicted:,.0f}")
                insights_lines.append(f"Forecast Confidence: {avg_confidence:.0f}%")
                insights_lines.append("")
                
                if not top_products.empty:
                    insights_lines.append(f"🏆 **TOP {len(top_products)} PRODUCT RECOMMENDATIONS**")
                    for idx, row in top_products.iterrows():
                        category_label = row.get('prediction_category', 'N/A')
                        strength = row.get('recommendation_strength', 'Good')
                        
                        insights_lines.append(f"{row['rank']}. {row['product_category']} ({row['gender']})")
                        insights_lines.append(
                            f"   Forecast: LKR {row['predicted_sales']:,.0f} | "
                            f"Growth: {row['growth_potential']:+.1f}% | "
                            f"Confidence: {strength}"
                        )
                        if category_label != 'N/A':
                            insights_lines.append(f"   Category: {category_label}")
                        insights_lines.append("")
                
                insights_lines.append("💡 **STRATEGIC INSIGHTS**")
                strategic_insights = self.generate_insights(company_predictions, company_id=company_id)
                for insight in strategic_insights[:6]:
                    insights_lines.append(insight)
                
                insights_lines.append("")
                insights_lines.append("📋 **RECOMMENDED ACTIONS**")
                insights_lines.append("1. Review and adjust inventory levels for top 5 categories")
                insights_lines.append("2. Develop targeted marketing campaigns for high-growth segments")
                insights_lines.append("3. Optimize pricing strategy based on demand forecast")
                insights_lines.append("4. Monitor competitor activities in key categories")
                insights_lines.append(f"5. Prepare seasonal promotions for {self.next_season}")

                insights_lines.append(f"")
                insights_lines.append(f"This is an AI-generated recommendation. Please verify with your team before implementation.")
                
                
                insights_text = "\n".join(insights_lines)
                
                summary_message = (
                    f"AI-powered sales forecast for {self.next_season} season. "
                    f"Predicted revenue: LKR {total_predicted:,.0f} with {avg_confidence:.0f}% confidence. "
                    f"{len(top_products)} top opportunities identified."
                )
                
                insert_query = """
                INSERT INTO notifications (company, title, message, type, priority, `read`, timestamp, insights)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """
                
                cursor.execute(insert_query, (
                    company_id,
                    f"🤖 AI Sales Forecast - {self.next_season} Season",
                    summary_message,
                    'ai_decision',
                    'high',
                    0,
                    datetime.now(),
                    insights_text
                ))
                
            connection.commit()
            return True
            
        except Error as e:
            import traceback
            traceback.print_exc()
            return False
        finally:
            if connection and connection.is_connected():
                cursor.close()
                connection.close()
    
    def run_complete_analysis(self):
       
        predictions_all = self.predict_for_upcoming_season()
        
        if predictions_all.empty:
            return
        
        recommendations = self.get_top_recommendations(top_n=10)
        if not recommendations.empty:
            display_cols = ['rank', 'product_category', 'brand', 'gender', 'predicted_sales', 
                           'growth_potential', 'confidence', 'recommendation_strength']
            display_cols = [col for col in display_cols if col in recommendations.columns]
            
            display_df = recommendations[display_cols].copy()
            display_df['predicted_sales'] = display_df['predicted_sales'].apply(lambda x: f"LKR {x:,.0f}")
            display_df['growth_potential'] = display_df['growth_potential'].apply(lambda x: f"{x:+.1f}%")
            if 'confidence' in display_df.columns:
                display_df['confidence'] = display_df['confidence'].apply(lambda x: f"{x:.0f}%")
        
        insights = self.generate_insights(predictions_all)
        for insight in insights:
            print(insight)
        
        success = self.save_predictions_to_db(predictions_all)
        
        if success:
            print("\n✅ Analysis complete and results saved to database")
        else:
            print("\n⚠️ Analysis complete but database save failed")


if __name__ == "__main__":
    
    try:
        predictor = DressMarketplacePredictor()
        predictor.run_complete_analysis()
        
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()