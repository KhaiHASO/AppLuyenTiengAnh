import sqlite3
import os

def escape_sql_str(val):
    if val is None:
        return 'NULL'
    # Double single quotes to escape
    escaped = str(val).replace("'", "''")
    return f"'{escaped}'"

def export_sqlite_to_sql(sqlite_path, sql_output_path):
    print(f"Exporting {sqlite_path} to PostgreSQL compatible SQL script: {sql_output_path}...")
    
    conn = sqlite3.connect(sqlite_path)
    cursor = conn.cursor()
    
    with open(sql_output_path, "w", encoding="utf-8") as f:
        # Header comments
        f.write("-- PostgreSQL / MySQL Compatible SQL Dump\n")
        f.write("-- Generated from SQLite app_data.db\n")
        f.write("-- Target: PostgreSQL / MySQL / SQL Server\n\n")
        
        # Transaction block for efficiency
        f.write("BEGIN;\n\n")
        
        # Drops in case tables exist
        tables = ["reviews", "vstep_questions", "grammar_points", "word_collocations", "word_examples", "words"]
        for table in tables:
            f.write(f"DROP TABLE IF EXISTS {table} CASCADE;\n")
        f.write("\n")
        
        # Schema Definitions
        f.write("""CREATE TABLE words (
    id SERIAL PRIMARY KEY,
    word VARCHAR(255) NOT NULL,
    lemma VARCHAR(255),
    pos VARCHAR(100),
    cefr_level VARCHAR(50),
    frequency_zipf NUMERIC(5, 2),
    priority_score NUMERIC(5, 2),
    topic VARCHAR(255),
    vietnamese_meaning TEXT,
    ipa VARCHAR(255),
    source VARCHAR(255)
);

CREATE TABLE word_examples (
    id SERIAL PRIMARY KEY,
    word_id INT,
    sentence_en TEXT NOT NULL,
    sentence_vi TEXT,
    level VARCHAR(50),
    source VARCHAR(255),
    is_verified INT,
    FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
);

CREATE TABLE word_collocations (
    id SERIAL PRIMARY KEY,
    word_id INT,
    phrase VARCHAR(500) NOT NULL,
    translation TEXT,
    example TEXT,
    FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
);

CREATE TABLE grammar_points (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    cefr_level VARCHAR(50),
    explanation_vi TEXT,
    example TEXT
);

CREATE TABLE vstep_questions (
    id SERIAL PRIMARY KEY,
    skill VARCHAR(50) NOT NULL,
    part VARCHAR(100),
    question_type VARCHAR(100),
    prompt TEXT NOT NULL,
    options TEXT,
    answer TEXT,
    explanation_vi TEXT,
    level VARCHAR(50)
);

CREATE TABLE reviews (
    id SERIAL PRIMARY KEY,
    user_id INT,
    word_id INT,
    ease_factor NUMERIC(5, 2),
    interval_days INT,
    next_review_at TIMESTAMP,
    correct_count INT,
    wrong_count INT,
    FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
);

""")
        
        # Insert statements for each table
        tables_to_export = [
            ("words", ["id", "word", "lemma", "pos", "cefr_level", "frequency_zipf", "priority_score", "topic", "vietnamese_meaning", "ipa", "source"]),
            ("word_examples", ["id", "word_id", "sentence_en", "sentence_vi", "level", "source", "is_verified"]),
            ("word_collocations", ["id", "word_id", "phrase", "translation", "example"]),
            ("grammar_points", ["id", "title", "cefr_level", "explanation_vi", "example"]),
            ("vstep_questions", ["id", "skill", "part", "question_type", "prompt", "options", "answer", "explanation_vi", "level"])
        ]
        
        for table_name, columns in tables_to_export:
            print(f"  Exporting table {table_name}...")
            f.write(f"-- Data for table {table_name}\n")
            cols_str = ", ".join(columns)
            
            cursor.execute(f"SELECT {cols_str} FROM {table_name}")
            rows = cursor.fetchall()
            
            # Batch inserts to make import much faster and file smaller
            if rows:
                batch_size = 500
                for i in range(0, len(rows), batch_size):
                    batch = rows[i:i+batch_size]
                    values_lines = []
                    for row in batch:
                        vals_str = ", ".join(escape_sql_str(val) for val in row)
                        values_lines.append(f"({vals_str})")
                    
                    f.write(f"INSERT INTO {table_name} ({cols_str}) VALUES\n")
                    f.write(",\n".join(values_lines))
                    f.write(";\n")
            f.write("\n")
            
        f.write("COMMIT;\n")
        
    conn.close()
    print("Export complete.")

if __name__ == "__main__":
    export_sqlite_to_sql("database/app_data.db", "database/app_data.sql")
