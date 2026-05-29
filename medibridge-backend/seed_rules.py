import os
from dotenv import load_dotenv
load_dotenv()
from app import create_app, db
from app.models.allocation_rule import AllocationRule

app = create_app()
with app.app_context():
    rules = AllocationRule.query.all()
    if not rules:
        print("No rules found. Seeding defaults...")
        default_rules = [
            AllocationRule(
                item_type='medicine',
                max_quantity_per_request=50,
                max_quantity_per_month=200,
                is_active=True,
                note="Default medicine allocation limits"
            ),
            AllocationRule(
                item_type='kit',
                max_quantity_per_request=10,
                max_quantity_per_month=30,
                is_active=True,
                note="Default kit allocation limits"
            )
        ]
        db.session.add_all(default_rules)
        db.session.commit()
        print("Default rules seeded.")
    else:
        print(f"Found {len(rules)} existing rules:")
        for r in rules:
            print(r.to_dict())
