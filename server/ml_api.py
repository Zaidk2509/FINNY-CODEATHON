from flask import Flask, request, jsonify
import ml_classifier
from threading import Thread

app = Flask(__name__)

# Initialize model in background
def train_model_in_background():
    ml_classifier.train_model()

# Start training in background
Thread(target=train_model_in_background).start()

@app.route('/api/classify', methods=['POST'])
def classify_transaction():
    """API endpoint to classify a transaction as need or want"""
    try:
        data = request.json
        result = ml_classifier.handle_api_request(data)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001)