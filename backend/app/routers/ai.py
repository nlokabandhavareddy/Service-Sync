from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import joblib
import pandas as pd
import os

router = APIRouter(
    prefix="/ai",
    tags=["ai"]
)

# Load the model lazily
_model = None

def get_model():
    global _model
    if _model is None:
        model_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "ml_models", "cost_predictor.joblib")
        if not os.path.exists(model_path):
            raise HTTPException(status_code=503, detail="AI Model is not trained yet.")
        _model = joblib.load(model_path)
    return _model

class PredictionRequest(BaseModel):
    vehicle_type: str
    vehicle_brand: str
    service_type: str

class PredictionResponse(BaseModel):
    estimated_cost_inr: float

@router.post("/predict-cost", response_model=PredictionResponse)
def predict_cost(request: PredictionRequest):
    model = get_model()
    
    # Create a dataframe for the input
    input_data = pd.DataFrame([{
        'vehicle_type': request.vehicle_type,
        'vehicle_brand': request.vehicle_brand,
        'service_type': request.service_type
    }])
    
    try:
        predicted_cost = model.predict(input_data)[0]
        # Round to nearest 100
        predicted_cost = round(predicted_cost / 100) * 100
        return PredictionResponse(estimated_cost_inr=max(0, predicted_cost))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
