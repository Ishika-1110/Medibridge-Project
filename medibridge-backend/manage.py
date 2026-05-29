import os
from flask.cli import FlaskGroup
from app import create_app, db, bcrypt
from app.models.users import User

app = create_app(os.getenv('FLASK_CONFIG') or 'default')

@app.cli.command('seed-admin')
def seed_admin():
    """Seeds the first admin user from environment variables."""
    email = os.environ.get('ADMIN_EMAIL', 'admin@medibridge.com')
    password = os.environ.get('ADMIN_PASSWORD', 'admin123')
    name = os.environ.get('ADMIN_NAME', 'System Admin')
    
    if User.query.filter_by(email=email).first():
        print(f"Admin with email {email} already exists.")
        return

    hashed_password = bcrypt.generate_password_hash(password).decode('utf-8')
    admin_user = User(
        name=name,
        email=email,
        password_hash=hashed_password,
        role='admin',
        status='approved'
    )
    
    db.session.add(admin_user)
    db.session.commit()
    print(f"Admin user {email} created successfully.")

@app.cli.command('init-db')
def init_db():
    """Initializes the database by creating all tables."""
    with app.app_context():
        db.create_all()
        print("Database tables created.")

cli = FlaskGroup(create_app=lambda: create_app(os.getenv('FLASK_CONFIG') or 'default'))

if __name__ == '__main__':
    cli()
