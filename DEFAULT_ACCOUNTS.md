# Default User Accounts

## 🔑 Default Login Credentials

The system has been set up with **2 default user accounts** for testing:

### 👨‍💼 Admin Account
- **Email**: `admin@mededu.com`
- **Password**: `admin123`
- **Role**: `admin`
- **Access**: Full access including admin features (upload PDFs, manage content)

### 👨‍🎓 Student Account
- **Email**: `student@mededu.com`
- **Password**: `student123`
- **Role**: `student`
- **Access**: Standard student features

## 📝 How to Use

1. **Go to**: http://localhost:3000/login
2. **Enter one of the credentials above**
3. **Click "Login"**
4. You'll be redirected to the dashboard

## ⚠️ Important Notes

- These are **default test accounts** - change passwords in production!
- You can also **register new accounts** using the "Sign Up" tab
- All passwords are hashed using bcrypt (secure)
- Admin account has special privileges (can upload PDFs to library)

## 🔒 Security

For production deployment:
1. Change default passwords
2. Remove or disable default accounts
3. Use strong passwords
4. Enable additional security measures

## 📊 Current Database Users

You can check all users in the database:
```bash
psql -d meduuu -c "SELECT id, name, email, role FROM \"user\";"
```

