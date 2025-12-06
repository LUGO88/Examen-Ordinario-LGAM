
import os
from sqlalchemy import create_engine, text

# Hardcoded new credentials to verify EXACTLY this DB
DATABASE_URL = "mysql+mysqlconnector://root:NeuCXbGjdDqQFBMEBQFbqXPplYNwgTct@metro.proxy.rlwy.net:17995/railway"

try:
    print(f"Connecting to: {DATABASE_URL}")
    engine = create_engine(DATABASE_URL)
    with engine.connect() as connection:
        result = connection.execute(text("SHOW TABLES"))
        tables = result.fetchall()
        print("\n--- TABLES IN DB ---")
        if not tables:
            print("No tables found.")
        for table in tables:
            print(table[0])
            
        # Verify Alumnos count if table exists
        if any(t[0] == 'alumnos' for t in tables):
            count = connection.execute(text("SELECT count(*) FROM alumnos")).scalar()
            print(f"\nAlumnos count: {count}")

except Exception as e:
    print(f"\nConnection Error: {e}")
