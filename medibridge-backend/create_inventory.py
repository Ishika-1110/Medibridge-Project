import os
from datetime import date, timedelta
from dotenv import load_dotenv
load_dotenv()
from app import create_app, db
from app.models.medicine import Medicine
from app.models.inventory import Inventory

app = create_app()
with app.app_context():
    seller_id = 4
    med = Medicine(
        seller_id=seller_id,
        name="Paracetamol 500mg",
        batch_number="B12345",
        quantity=1000,
        expiry_date=date.today() + timedelta(days=365),
        mrp=20.0,
        category='tablet',
        is_sealed_confirmed=True,
        verification_status='approved'
    )
    db.session.add(med)
    db.session.commit()
    print(f"Medicine created with ID {med.id}")
    
    inv = Inventory(
        medicine_id=med.id,
        available_quantity=500,
        listed_price=15.0,
        is_active=True
    )
    db.session.add(inv)
    db.session.commit()
    print(f"Inventory record created for medicine {med.id}")
