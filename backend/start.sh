#!/bin/bash
# Startup script for MedEd Pro Backend
# This ensures the Gemini API key is properly loaded

cd "$(dirname "$0")"
source venv/bin/activate

# Load environment variables from .env file
export $(cat .env | grep -v '^#' | grep -v '^$' | xargs)

# Start the server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

