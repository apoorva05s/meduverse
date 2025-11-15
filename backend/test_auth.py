#!/usr/bin/env python3
"""Test script to diagnose auth issues"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from db import get_session
from models import User
from sqlmodel import select
from auth_utils import get_password_hash, verify_password

print("Testing database connection...")
try:
    with next(get_session()) as session:
        print("✓ Database connection successful")
        
        # Check if any users exist
        users = session.exec(select(User)).all()
        print(f"Found {len(users)} users in database")
        
        # Try to create a test user
        test_email = "test@test.com"
        existing = session.exec(select(User).where(User.email == test_email)).first()
        if existing:
            print(f"User {test_email} already exists")
        else:
            print(f"Creating test user {test_email}...")
            password_hash = get_password_hash("test123")
            user = User(
                name="Test User",
                email=test_email,
                password_hash=password_hash,
                role="student"
            )
            session.add(user)
            session.commit()
            session.refresh(user)
            print(f"✓ Test user created with ID: {user.id}")
        
        # Test password verification
        user = session.exec(select(User).where(User.email == test_email)).first()
        if user:
            is_valid = verify_password("test123", user.password_hash)
            print(f"✓ Password verification: {is_valid}")
        
except Exception as e:
    print(f"✗ Error: {e}")
    import traceback
    traceback.print_exc()

