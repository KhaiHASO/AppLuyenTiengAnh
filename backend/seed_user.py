from app.database import SessionLocal
from app import models

db = SessionLocal()
try:
    # First, run create_all to make sure tables are initialized
    from app.database import engine, Base
    Base.metadata.create_all(bind=engine)
    
    user = db.query(models.User).filter(models.User.id == 1).first()
    if not user:
        print("Seeding default user with ID = 1...")
        default_user = models.User(id=1, name="Học Viên VSTEP", target_level="B2", current_level="B1")
        db.add(default_user)
        db.commit()
        print("Seeding complete.")
    else:
        print("Default user already exists.")
finally:
    db.close()
