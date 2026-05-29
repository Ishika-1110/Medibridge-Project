import os
from dotenv import load_dotenv
load_dotenv()
from app import create_app, db, bcrypt
from app.models.users import User
from app.models.entities import Entity

app = create_app()
with app.app_context():
    email = "buyer@medibridge.com"
    u = User.query.filter_by(email=email).first()
    if not u:
        u = User(
            name="Test Buyer",
            email=email,
            password_hash=bcrypt.generate_password_hash("buyer123").decode('utf-8'),
            role='buyer',
            status='approved'
        )
        db.session.add(u)
        db.session.commit()
        print("User created.")
    else:
        print("User already exists.")
        
    e = Entity.query.filter_by(user_id=u.id).first()
    if not e:
        e = Entity(
            user_id=u.id,
            entity_type='ngo',
            license_number='NGO-12345',
            contact_number='1234567890',
            address='123 NGO Street',
            city='Mumbai',
            state='Maharashtra',
            pincode='400001',
            approval_status='approved'
        )
        db.session.add(e)
        db.session.commit()
        print("Entity created.")
    else:
        print("Entity already exists.")
