#!/bin/bash
echo "Starting ATS Backend Server..."
cd app
echo "Setting up environment..."
export DEBUG=true
export ENVIRONMENT=development
export API_V1_STR=/api/v1
export PROJECT_NAME="ATS Backend"
export VERSION=1.0.0
export FRONTEND_URL=http://localhost:3000

echo "Starting FastAPI server..."
echo "API will be available at http://localhost:8000"
echo "Swagger docs at http://localhost:8000/docs"

python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000 