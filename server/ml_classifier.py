import numpy as np
import pandas as pd
from sklearn.preprocessing import LabelEncoder, StandardScaler
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout
import random
import pickle
import os
import json

# Model file path
MODEL_FILE_PATH = 'ml_model.pkl'
SCALER_FILE_PATH = 'scaler.pkl'
ENCODER_FILE_PATH = 'encoder.pkl'

# Configuration & Data Generation
CATEGORY_ALLOCATIONS = {
    'Food': 0.45,
    'Transport': 0.15,
    'Entertainment': 0.20,
    'Shopping': 0.20
}

def generate_synthetic_data(num_samples=5000):
    """Generate synthetic transaction data for training"""
    np.random.seed(42)
    data = pd.DataFrame({
        'amount_ratio': np.random.uniform(0.1, 2.5, num_samples),
        'category': np.random.choice(list(CATEGORY_ALLOCATIONS.keys()), num_samples),
        'transaction_count': np.random.randint(1, 15, num_samples),
        'budget_remaining_ratio': np.random.uniform(0, 1.5, num_samples)
    })

    def label_expense(row):
        # Base probability influenced by budget remaining, transaction frequency, and amount
        base_prob = (0.6 * min(1, row['budget_remaining_ratio']) +
                    0.3 * (1 / np.log(row['transaction_count'] + 1)) +
                    0.1 * (1 - min(row['amount_ratio'], 1)))
        
        # For "Food" category, increase probability of being a need
        if row['category'] == 'Food':
            base_prob += 0.2
        # For "Entertainment", decrease probability of being a need
        elif row['category'] == 'Entertainment':
            base_prob -= 0.3
            
        # Ensure probability is within valid range
        base_prob = max(0.1, min(0.9, base_prob))
        
        return 'need' if random.random() < base_prob else 'want'

    data['label'] = data.apply(label_expense, axis=1)
    return data

def train_model():
    """Train the neural network model and save it"""
    print("Training new ML model for transaction classification...")
    
    # Generate training data
    synthetic_data = generate_synthetic_data()
    
    # Prepare encoders
    le_category = LabelEncoder()
    le_label = LabelEncoder()
    
    # Prepare features
    X = synthetic_data[['amount_ratio', 'category', 'transaction_count', 'budget_remaining_ratio']].copy()
    X['category'] = le_category.fit_transform(X['category'])
    y = le_label.fit_transform(synthetic_data['label'])
    
    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    # Neural Network Model
    model = Sequential([
        Dense(64, activation='relu', input_shape=(X_scaled.shape[1],)),
        Dropout(0.3),
        Dense(32, activation='relu'),
        Dropout(0.2),
        Dense(1, activation='sigmoid')  # Binary classification (need vs want)
    ])
    
    model.compile(optimizer='adam',
                loss='binary_crossentropy',
                metrics=['accuracy'])
    
    # Train model
    model.fit(X_scaled, y, epochs=15, batch_size=32, validation_split=0.2, verbose=1)
    
    # Save model and preprocessing components
    with open(MODEL_FILE_PATH, 'wb') as f:
        pickle.dump(model, f)
    
    with open(SCALER_FILE_PATH, 'wb') as f:
        pickle.dump(scaler, f)
    
    with open(ENCODER_FILE_PATH, 'wb') as f:
        pickle.dump((le_category, le_label), f)
    
    print(f"Model trained with accuracy: {model.evaluate(X_scaled, y, verbose=0)[1]:.4f}")
    return model, scaler, le_category, le_label

def load_model():
    """Load the trained model or train a new one if it doesn't exist"""
    if (os.path.exists(MODEL_FILE_PATH) and 
        os.path.exists(SCALER_FILE_PATH) and 
        os.path.exists(ENCODER_FILE_PATH)):
        
        print("Loading existing ML model...")
        with open(MODEL_FILE_PATH, 'rb') as f:
            model = pickle.load(f)
        
        with open(SCALER_FILE_PATH, 'rb') as f:
            scaler = pickle.load(f)
        
        with open(ENCODER_FILE_PATH, 'rb') as f:
            le_category, le_label = pickle.load(f)
            
        return model, scaler, le_category, le_label
    else:
        print("No existing model found, training new model...")
        return train_model()

def classify_transaction(amount, category, subcategory, weekly_budget, total_spent, transaction_count=5):
    """Classify a transaction as need or want using the neural network model"""
    # Load or train the model
    model, scaler, le_category, le_label = load_model()
    
    # Calculate features
    amount_ratio = amount / (weekly_budget / 7)  # Ratio to daily budget
    budget_remaining_ratio = (weekly_budget - total_spent) / weekly_budget  # How much budget remains
    
    # Prepare input data
    input_data = pd.DataFrame({
        'amount_ratio': [amount_ratio],
        'category': [category],
        'transaction_count': [transaction_count],
        'budget_remaining_ratio': [budget_remaining_ratio]
    })
    
    # Transform categorical data
    try:
        input_data['category'] = le_category.transform(input_data['category'])
    except ValueError:
        # If category is not in training data, use a default value
        input_data['category'] = 0
    
    # Scale input data
    input_scaled = scaler.transform(input_data)
    
    # Predict
    prediction = model.predict(input_scaled, verbose=0)[0][0]
    
    # Map prediction to need/want
    is_need = prediction >= 0.5
    class_names = le_label.classes_
    class_idx = 1 if is_need else 0
    class_name = 'need' if is_need else 'want'
    
    # Debug info
    print(f"ML Classification: {category}/{subcategory} ${amount}")
    print(f"Features: amount_ratio={amount_ratio:.2f}, budget_remaining={budget_remaining_ratio:.2f}")
    print(f"Prediction: {prediction:.4f} -> {class_name} (Confidence: {max(prediction, 1-prediction):.4f})")
    
    return is_need, max(prediction, 1-prediction)

# Create an API handler for the ML model
def handle_api_request(request_data):
    """Handle API request for transaction classification"""
    amount = request_data.get('amount')
    category = request_data.get('category')
    subcategory = request_data.get('subcategory')
    weekly_budget = request_data.get('weekly_budget', 3000)
    total_spent = request_data.get('total_spent', 0)
    transaction_count = request_data.get('transaction_count', 5)
    
    is_need, probability = classify_transaction(
        amount, category, subcategory, weekly_budget, total_spent, transaction_count
    )
    
    return {
        'is_need': bool(is_need),
        'probability': float(probability),
        'classification': 'need' if is_need else 'want'
    }

# Start the model training in the background if run directly
if __name__ == "__main__":
    train_model()