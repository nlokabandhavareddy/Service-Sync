import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestRegressor
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
import joblib
import os

def train():
    print("Loading dataset...")
    # Load the dataset (it is tab-separated based on earlier inspection)
    df = pd.read_csv("dataset.csv", sep="\t")
    
    # We want to predict the final_cost_inr or estimated_cost_inr. 
    # Let's use final_cost_inr if available, otherwise estimated_cost_inr
    df['target_cost'] = pd.to_numeric(df['final_cost_inr'], errors='coerce')
    df['target_cost'] = df['target_cost'].fillna(pd.to_numeric(df['estimated_cost_inr'], errors='coerce'))
    
    # Drop rows where target cost is NaN
    df = df.dropna(subset=['target_cost'])
    
    # Select features
    features = ['vehicle_type', 'vehicle_brand', 'service_type']
    
    X = df[features]
    y = df['target_cost']
    
    print(f"Training on {len(X)} records...")
    
    # Create a preprocessing pipeline
    # We will one-hot encode categorical features and handle unknown categories
    preprocessor = ColumnTransformer(
        transformers=[
            ('cat', OneHotEncoder(handle_unknown='ignore'), features)
        ]
    )
    
    # Create a Random Forest Regressor pipeline
    model = Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('regressor', RandomForestRegressor(n_estimators=100, random_state=42))
    ])
    
    # Split the data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("Fitting model...")
    model.fit(X_train, y_train)
    
    # Evaluate
    score = model.score(X_test, y_test)
    print(f"Model R^2 Score: {score:.4f}")
    
    # Save the model
    os.makedirs("ml_models", exist_ok=True)
    joblib.dump(model, "ml_models/cost_predictor.joblib")
    print("Model saved to ml_models/cost_predictor.joblib")

if __name__ == "__main__":
    train()
