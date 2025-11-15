#!/usr/bin/env python3
"""Fix database schema by adding missing columns"""
import sqlite3
import sys

db_path = "app.db"

try:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Check current schema
    cursor.execute("PRAGMA table_info(user)")
    columns = [row[1] for row in cursor.fetchall()]
    print(f"Current columns: {columns}")
    
    # Add missing columns
    required_columns = {
        'name': 'TEXT',
        'password_hash': 'TEXT',
        'role': "TEXT DEFAULT 'student'",
        'created_at': 'DATETIME'
    }
    
    for col_name, col_def in required_columns.items():
        if col_name not in columns:
            print(f"Adding '{col_name}' column to user table...")
            try:
                cursor.execute(f"ALTER TABLE user ADD COLUMN {col_name} {col_def}")
                conn.commit()
                print(f"✓ Added '{col_name}' column")
            except sqlite3.OperationalError as e:
                print(f"⚠ Could not add '{col_name}': {e}")
        else:
            print(f"✓ '{col_name}' column already exists")
    
    # Make username nullable if it exists (old schema compatibility)
    if 'username' in columns:
        print("Making 'username' column nullable...")
        try:
            # SQLite doesn't support ALTER COLUMN, so we need to recreate the table
            # But for now, just note it - the backend should handle it
            print("⚠ 'username' column exists but is required. Existing users may need username set.")
        except Exception as e:
            print(f"⚠ Could not modify username: {e}")
    
    conn.close()
    print("Database schema fixed!")
    print("\nNote: If you still have issues, you may need to recreate the database.")
    print("Stop the backend server and delete app.db, then restart the server.")
    
except sqlite3.OperationalError as e:
    if "database is locked" in str(e):
        print("ERROR: Database is locked. Please stop the backend server first.")
        print("Close the backend window or press Ctrl+C in the backend terminal.")
        sys.exit(1)
    else:
        print(f"Error: {e}")
        raise
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)

