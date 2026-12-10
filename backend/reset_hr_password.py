
from getpass import getpass
from app.database import SessionLocal
from app.models.user import User
from app.services.auth import hash_password

db = SessionLocal()

try:
    user = (
        db.query(User)
        .filter(User.email == "employee@company.com")
        .first()
    )

    if not user:
        print("Employee account not found.")
    else:
        password = input("Enter a new password (12+ characters): ")
        confirm = input("Confirm the new password: ")

        if len(password) < 12:
            print("Password must be at least 12 characters.")
        elif password != confirm:
            print("Passwords do not match. Try again.")
        else:
            user.password_hash = hash_password(password)
            db.commit()
            print("Employee password reset successfully.")

except Exception as exc:
    db.rollback()
    print(f"Password reset failed: {exc}")

finally:
    db.close()
