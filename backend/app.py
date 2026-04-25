from flask import Flask
from flask_cors import CORS
from extensions import db, jwt
import os

# Load .env file
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))


def create_app():
    app = Flask(__name__)

    app.config['SECRET_KEY'] = os.environ.get(
        'SECRET_KEY', 'studyai-secret-karim-2024')
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get(
        'DATABASE_URL', 'sqlite:///studyai.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = os.environ.get(
        'JWT_SECRET_KEY', 'jwt-studyai-karim-hasabelnaby-2024-secret-key-minimum-32-bytes')
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = 86400
    app.config['UPLOAD_FOLDER'] = os.path.join(
        os.path.dirname(__file__), 'uploads')
    app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024

    # Email handled by SendGrid — no SMTP config needed

    CORS(app, resources={r"/api/*": {"origins": "*"}},
         supports_credentials=True)

    db.init_app(app)
    jwt.init_app(app)

    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(os.path.join(os.path.dirname(
        __file__), 'vector_db'), exist_ok=True)

    from routes.auth_routes import auth_bp
    from routes.project_routes import project_bp
    from routes.chat_routes import chat_bp
    from routes.admin_routes import admin_bp
    from routes.settings_routes import settings_bp
    from routes.contact_routes import contact_bp

    app.register_blueprint(auth_bp,     url_prefix='/api/auth')
    app.register_blueprint(project_bp,  url_prefix='/api/projects')
    app.register_blueprint(chat_bp,     url_prefix='/api/chats')
    app.register_blueprint(admin_bp,    url_prefix='/api/admin')
    app.register_blueprint(settings_bp, url_prefix='/api/settings')
    app.register_blueprint(contact_bp,  url_prefix='/api/contact')

    with app.app_context():
        db.create_all()
        _seed()

    return app


def _seed():
    from extensions import db
    from models.models import User, Setting

    if not User.query.filter_by(email='admin@studyai.com').first():
        admin = User(name='Admin', email='admin@studyai.com',
                     role='admin', is_verified=True)
        admin.set_password('admin123')
        db.session.add(admin)

    defaults = {
        'about_title':           'About StudyAI',
        'about_text':            'StudyAI is an AI-powered learning platform that helps students master any subject through intelligent document analysis and conversational tutoring. Created by Karim Hasabelnaby.',
        'contact_email':         'support@studyai.com',
        'contact_whatsapp':      '+201234567890',
        'contact_linkedin':      'https://linkedin.com/in/karim-hasabelnaby',
        'feature_create_project': 'true',
        'feature_use_chat':      'true',
        'creator_name':          'Karim Hasabelnaby',
    }
    for key, value in defaults.items():
        if not Setting.query.filter_by(key=key).first():
            db.session.add(Setting(key=key, value=value))

    db.session.commit()


if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, host='0.0.0.0', port=5001, use_reloader=False)
