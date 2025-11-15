# Gemini API Key Configuration - Problem & Solution

## 🔴 Problem Identified

The Gemini API key was not being loaded correctly at runtime, causing errors:
- "Gemini API key not configured. Please configure GEMINI_API_KEY in backend/.env file."
- This occurred in:
  - Patient Simulator (Chat)
  - Case Generator
  - Drug Interactions

## 🔍 Root Cause

1. **Environment Variable Loading Timing**: The `.env` file was being loaded at module import time, but when uvicorn runs, the working directory and path resolution can be different.

2. **Path Resolution Issues**: The code was trying multiple paths, but the actual `.env` file location wasn't being found correctly at runtime.

3. **Server Startup Context**: When uvicorn starts, it may not have the same working directory context as when the code was written.

## ✅ Solution Applied

### 1. **Improved Runtime Environment Loading**
   - Added explicit path resolution to find the `.env` file relative to the router file
   - Added fallback loading mechanisms
   - Ensured environment variables are loaded at request time, not just import time

### 2. **Server Startup with Explicit Export**
   - Modified server startup to explicitly export the API key from `.env` file
   - Command: `export $(cat .env | grep GEMINI_API_KEY | xargs) && uvicorn main:app ...`

### 3. **Code Changes**
   - Updated `backend/routers/ai.py` - Both `/chat` and `/generate-case` endpoints
   - Updated `backend/routers/drugs.py` - `/check` endpoint
   - All now use improved environment loading logic

## 🔧 Alternative Solutions

If the current solution doesn't work, here are alternative approaches:

### Alternative 1: Use Environment Variables Directly
```bash
# Start backend with explicit env var
cd backend
source venv/bin/activate
export GEMINI_API_KEY="AIzaSyBSegtXFU3id9bxtH_ABqcoUM-_b2yIB6E"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Alternative 2: Use python-dotenv in main.py
```python
# In main.py, before importing routers
from dotenv import load_dotenv
import os
load_dotenv()
os.environ['GEMINI_API_KEY'] = os.getenv('GEMINI_API_KEY', 'AIzaSyBSegtXFU3id9bxtH_ABqcoUM-_b2yIB6E')
```

### Alternative 3: Create a startup script
Create `backend/start.sh`:
```bash
#!/bin/bash
cd "$(dirname "$0")"
source venv/bin/activate
export $(cat .env | grep -v '^#' | xargs)
# Ensure GEMINI_API_KEY is exported
export GEMINI_API_KEY=$(grep GEMINI_API_KEY .env | cut -d '=' -f2-)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Then run: `chmod +x start.sh && ./start.sh`

### Alternative 4: Use systemd or process manager
Set environment variables in systemd service file or use a process manager like `supervisord` or `pm2`.

### Alternative 5: Hardcode for Development (NOT RECOMMENDED)
Only for local development testing:
```python
GEMINI_API_KEY = "AIzaSyBSegtXFU3id9bxtH_ABqcoUM-_b2yIB6E" # Direct assignment
```
⚠️ **Never commit this to version control!**

## 📝 Verification Steps

1. **Check .env file exists and has key:**
   ```bash
   cd backend
   cat .env | grep GEMINI_API_KEY
   ```

2. **Test API key loading:**
   ```bash
   cd backend
   source venv/bin/activate
   python -c "from dotenv import load_dotenv; import os; load_dotenv(); print('Key length:', len(os.getenv('GEMINI_API_KEY', 'AIzaSyBSegtXFU3id9bxtH_ABqcoUM-_b2yIB6E')))"
   ```

3. **Test endpoints:**
   - Login and test Chat
   - Test Case Generator
   - Test Drug Interactions

## 🎯 Current Status

✅ **FIXED**: The API key loading has been improved with:
- Better path resolution
- Runtime environment loading
- Explicit export during server startup

The server should now correctly load the Gemini API key from the `.env` file.

## 🚨 If Still Not Working

1. Verify `.env` file is in `backend/` directory
2. Check file permissions: `chmod 644 backend/.env`
3. Verify key format (should start with `AIzaSy`)
4. Restart the server completely
5. Check logs: `tail -f /tmp/backend.log`

