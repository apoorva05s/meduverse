# Troubleshooting Guide - Authentication Issues

## Current Status

✅ **Backend Server**: Running on http://localhost:8000
✅ **Frontend Server**: Running on http://localhost:3000
✅ **Login Endpoint**: Fixed (uses LoginRequest schema)
✅ **Registration Endpoint**: Code is correct (test client works)

## Known Issues & Solutions

### Issue 1: Blank Page After Login/Signup

**Symptoms**: After clicking "Sign In" or "Sign Up", page goes blank

**Causes**:
1. Frontend not receiving proper response from backend
2. Navigation happening before state is updated
3. JavaScript errors in browser console

**Solutions Applied**:
- ✅ Added delay before navigation (100ms)
- ✅ Improved error handling in AuthContext
- ✅ Better error messages displayed to user
- ✅ Added try-catch blocks

**To Debug**:
1. Open browser console (F12)
2. Check for JavaScript errors
3. Check Network tab for API call status
4. Look for CORS errors

### Issue 2: "NOT FOUND" on Registration

**Symptoms**: Registration shows "NOT FOUND" error

**Causes**:
1. Backend endpoint not properly registered
2. CORS issues
3. Request format incorrect

**Solutions Applied**:
- ✅ Verified endpoint is registered at `/api/auth/register`
- ✅ Added better error handling
- ✅ Improved CORS configuration

**To Debug**:
```bash
# Test registration directly
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@test.com","password":"test123"}'
```

### Issue 3: Bcrypt Compatibility

**Symptoms**: Internal server error during registration

**Causes**:
- Bcrypt version incompatibility with passlib

**Solutions Applied**:
- ✅ Added direct bcrypt fallback
- ✅ Password length validation (max 72 bytes)
- ✅ Try-catch with fallback

## Testing Steps

### 1. Test Backend Directly

```bash
# Health check
curl http://localhost:8000/api/health

# Register
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"test123"}'

# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

### 2. Test Frontend

1. Open http://localhost:3000
2. Open browser console (F12)
3. Go to Network tab
4. Try to register/login
5. Check:
   - API calls in Network tab
   - Console for errors
   - Response status codes

### 3. Check Logs

```bash
# Backend logs
tail -f /tmp/backend_final_fix.log

# Frontend logs (if running in terminal)
# Check the terminal where npm run dev is running
```

## Common Fixes

### If Registration Still Fails:

1. **Check if user already exists**:
   ```bash
   psql -d meduuu -c "SELECT * FROM \"user\" WHERE email='your@email.com';"
   ```

2. **Clear browser cache**:
   - Hard refresh: Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows)

3. **Check backend is running**:
   ```bash
   curl http://localhost:8000/api/health
   ```

4. **Restart backend**:
   ```bash
   pkill -f uvicorn
   cd backend
   source venv/bin/activate
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

## Expected Behavior

### Successful Registration:
1. User fills form
2. Clicks "Sign Up"
3. Toast notification: "Registration successful!"
4. Automatically redirected to `/dashboard`
5. User is logged in

### Successful Login:
1. User enters email/password
2. Clicks "Login"
3. Toast notification: "Login successful!"
4. Redirected to `/dashboard`
5. User data loaded

## Files Modified

- `backend/auth_utils.py` - Added bcrypt fallback
- `backend/routers/auth.py` - Fixed login, improved registration
- `backend/schemas.py` - Added LoginRequest
- `backend/main.py` - Added exception handler
- `UI:UX/src/services/api.ts` - Improved error handling
- `UI:UX/src/context/AuthContext.tsx` - Fixed login/register flow
- `UI:UX/src/components/LoginPage.tsx` - Added validation, better error handling

## Next Steps if Issues Persist

1. Check browser console for specific errors
2. Verify backend logs show the actual error
3. Test endpoints directly with curl
4. Ensure database is accessible
5. Verify CORS is properly configured

