from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.models import User, Project
from functools import wraps

admin_bp = Blueprint('admin', __name__)

def admin_required(f):
    @wraps(f)
    @jwt_required()
    def decorated(*args, **kwargs):
        user = User.query.get(get_jwt_identity())
        if not user or user.role != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return decorated


@admin_bp.route('/dashboard', methods=['GET'])
@admin_required
def dashboard():
    return jsonify({'stats': {
        'total_users':    User.query.count(),
        'total_projects': Project.query.count(),
        'active_users':   User.query.filter_by(is_blocked=False).count(),
        'verified_users': User.query.filter_by(is_verified=True).count(),
    }}), 200


@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_users():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({'users': [u.to_dict() for u in users]}), 200


@admin_bp.route('/users/<int:uid>/block', methods=['POST'])
@admin_required
def toggle_block(uid):
    user = User.query.get_or_404(uid)
    if user.role == 'admin':
        return jsonify({'error': 'Cannot block admin'}), 403
    user.is_blocked = not user.is_blocked
    db.session.commit()
    return jsonify({'user': user.to_dict()}), 200


@admin_bp.route('/projects', methods=['GET'])
@admin_required
def get_all_projects():
    projects = Project.query.order_by(Project.created_at.desc()).all()
    result = []
    for p in projects:
        d = p.to_dict()
        d['owner_name']  = p.owner.name
        d['owner_email'] = p.owner.email
        result.append(d)
    return jsonify({'projects': result}), 200


@admin_bp.route('/projects/<int:pid>/toggle', methods=['POST'])
@admin_required
def toggle_project(pid):
    p = Project.query.get_or_404(pid)
    p.is_active = not p.is_active
    db.session.commit()
    return jsonify({'project': p.to_dict()}), 200
