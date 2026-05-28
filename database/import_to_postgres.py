import psycopg2
import time

def import_sql(sql_file_path):
    print("Connecting to PostgreSQL database 'appluyende_local' on localhost:5432...")
    try:
        conn = psycopg2.connect(
            host="localhost",
            port=5432,
            user="postgres",
            password="postgres",
            database="appluyende_local"
        )
        conn.autocommit = True
        cursor = conn.cursor()
        print("Connected successfully. Reading SQL file...")
        
        with open(sql_file_path, "r", encoding="utf-8") as f:
            sql_content = f.read()
            
        print("Executing SQL commands... (This might take a few seconds due to 14,000+ examples)")
        start_time = time.time()
        
        # Execute the entire script
        cursor.execute(sql_content)
        
        end_time = time.time()
        print(f"Import completed successfully in {end_time - start_time:.2f} seconds!")
        
        # Verify counts
        cursor.execute("SELECT COUNT(*) FROM words")
        words_count = cursor.fetchone()[0]
        cursor.execute("SELECT COUNT(*) FROM grammar_points")
        grammar_count = cursor.fetchone()[0]
        print("Verified database counts:")
        print(f"  - Words: {words_count}")
        print(f"  - Grammar Points: {grammar_count}")
        
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error importing SQL data: {e}")

if __name__ == "__main__":
    import_sql("database/app_data.sql")
