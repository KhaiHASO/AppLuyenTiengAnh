import psycopg2

def run_migration_v3():
    print("Running migration v3 to add daily_plans and daily_plan_items tables...")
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
        
        # 1. Create daily_plans table
        print("  Creating daily_plans table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS daily_plans (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL,
            plan_date DATE NOT NULL,
            energy_mode VARCHAR(50) DEFAULT '15min',
            current_step INT DEFAULT 1,
            status VARCHAR(50) DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT unique_user_date UNIQUE (user_id, plan_date)
        );
        """)
        
        # 2. Create daily_plan_items table
        print("  Creating daily_plan_items table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS daily_plan_items (
            id SERIAL PRIMARY KEY,
            daily_plan_id INT NOT NULL,
            step_order INT NOT NULL,
            item_type VARCHAR(100) NOT NULL,
            title VARCHAR(255) NOT NULL,
            payload_json TEXT,
            status VARCHAR(50) DEFAULT 'pending',
            completed_at TIMESTAMP,
            FOREIGN KEY (daily_plan_id) REFERENCES daily_plans(id) ON DELETE CASCADE,
            CONSTRAINT unique_plan_step UNIQUE (daily_plan_id, step_order)
        );
        """)
        
        cursor.close()
        conn.close()
        print("Migration v3 complete.")
    except Exception as e:
        print(f"Error during migration v3: {e}")

if __name__ == "__main__":
    run_migration_v3()
