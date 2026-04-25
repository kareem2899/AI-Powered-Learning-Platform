from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.models import User, Setting
from functools import wraps

settings_bp = Blueprint('settings', __name__)

def admin_required(f):
    @wraps(f)
    @jwt_required()
    def decorated(*args, **kwargs):
        user = User.query.get(get_jwt_identity())
        if not user or user.role != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return decorated


@settings_bp.route('/', methods=['GET'])
def get_settings():
    settings = Setting.query.all()
    return jsonify({'settings': {s.key: s.value for s in settings}}), 200


@settings_bp.route('/', methods=['PUT'])
@admin_required
def update_settings():
    data = request.get_json() or {}
    for key, value in data.items():
        s = Setting.query.filter_by(key=key).first()
        if s:
            s.value = str(value)
        else:
            db.session.add(Setting(key=key, value=str(value)))
    db.session.commit()
    return jsonify({'message': 'Settings updated'}), 200
