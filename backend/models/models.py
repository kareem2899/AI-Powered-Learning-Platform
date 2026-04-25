from extensions import db
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash


class User(db.Model):
    __tablename__ = 'users'
    id          = db.Column(db.Integer, primary_key=True)
    name        = db.Column(db.String(100), nullable=False)
    email       = db.Column(db.String(120), unique=True, nullable=False)
    password    = db.Column(db.String(255), nullable=False)
    is_verified = db.Column(db.Boolean, default=False)
    role        = db.Column(db.String(10), default='user')
    is_blocked  = db.Column(db.Boolean, default=False)
    otp         = db.Column(db.String(10))
    otp_expires = db.Column(db.DateTime)
    reset_token = db.Column(db.String(255))
    reset_expires = db.Column(db.DateTime)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)
    projects    = db.relationship('Project', backref='owner', lazy=True, cascade='all, delete')

    def set_password(self, pw):   self.password = generate_password_hash(pw)
    def check_password(self, pw): return check_password_hash(self.password, pw)

    def to_dict(self):
        return {'id': self.id, 'name': self.name, 'email': self.email,
                'role': self.role, 'is_verified': self.is_verified,
                'is_blocked': self.is_blocked, 'created_at': self.created_at.isoformat()}


class Project(db.Model):
    __tablename__ = 'projects'
    id          = db.Column(db.Integer, primary_key=True)
    user_id     = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title       = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    is_active   = db.Column(db.Boolean, default=True)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)
    chats       = db.relationship('Chat', backref='project', lazy=True, cascade='all, delete')
    files       = db.relationship('File', backref='project', lazy=True, cascade='all, delete')

    def to_dict(self):
        return {'id': self.id, 'user_id': self.user_id, 'title': self.title,
                'description': self.description, 'is_active': self.is_active,
                'created_at': self.created_at.isoformat(),
                'file_count': len(self.files), 'chat_count': len(self.chats)}


class Chat(db.Model):
    __tablename__ = 'chats'
    id         = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id'), nullable=False)
    title      = db.Column(db.String(200), default='New Chat')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    messages   = db.relationship('Message', backref='chat', lazy=True, cascade='all, delete')

    def to_dict(self):
        return {'id': self.id, 'project_id': self.project_id, 'title': self.title,
                'created_at': self.created_at.isoformat(), 'message_count': len(self.messages)}


class Message(db.Model):
    __tablename__ = 'messages'
    id        = db.Column(db.Integer, primary_key=True)
    chat_id   = db.Column(db.Integer, db.ForeignKey('chats.id'), nullable=False)
    role      = db.Column(db.String(10), nullable=False)
    content   = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {'id': self.id, 'chat_id': self.chat_id, 'role': self.role,
                'content': self.content, 'timestamp': self.timestamp.isoformat()}


class File(db.Model):
    __tablename__ = 'files'
    id          = db.Column(db.Integer, primary_key=True)
    project_id  = db.Column(db.Integer, db.ForeignKey('projects.id'), nullable=False)
    filename    = db.Column(db.String(255), nullable=False)
    file_path   = db.Column(db.String(500), nullable=False)
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    is_processed = db.Column(db.Boolean, default=False)

    def to_dict(self):
        return {'id': self.id, 'project_id': self.project_id, 'filename': self.filename,
                'upload_date': self.upload_date.isoformat(), 'is_processed': self.is_processed}


class Setting(db.Model):
    __tablename__ = 'settings'
    id    = db.Column(db.Integer, primary_key=True)
    key   = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.Text)

    def to_dict(self):
        return {'key': self.key, 'value': self.value}
