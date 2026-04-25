from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.models import Project, File
import os

project_bp = Blueprint('projects', __name__)

def _check_feature(key):
    from models.models import Setting
    s = Setting.query.filter_by(key=f'feature_{key}').first()
    return (s is None) or (s.value not in ('false', '0'))


@project_bp.route('/', methods=['GET'])
@jwt_required()
def get_projects():
    uid = get_jwt_identity()
    projects = Project.query.filter_by(user_id=uid).order_by(Project.created_at.desc()).all()
    return jsonify({'projects': [p.to_dict() for p in projects]}), 200


@project_bp.route('/', methods=['POST'])
@jwt_required()
def create_project():
    if not _check_feature('create_project'):
        return jsonify({'error': 'Project creation is disabled. Contact the support team.'}), 403
    uid  = get_jwt_identity()
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    if not title:
        return jsonify({'error': 'Title is required'}), 400
    p = Project(user_id=uid, title=title, description=data.get('description', '').strip())
    db.session.add(p)
    db.session.commit()
    return jsonify({'project': p.to_dict()}), 201


@project_bp.route('/<int:pid>', methods=['GET'])
@jwt_required()
def get_project(pid):
    uid = get_jwt_identity()
    p   = Project.query.filter_by(id=pid, user_id=uid).first_or_404()
    return jsonify({'project': p.to_dict(), 'files': [f.to_dict() for f in p.files]}), 200


@project_bp.route('/<int:pid>', methods=['PUT'])
@jwt_required()
def update_project(pid):
    uid  = get_jwt_identity()
    p    = Project.query.filter_by(id=pid, user_id=uid).first_or_404()
    data = request.get_json() or {}
    p.title       = data.get('title', p.title)
    p.description = data.get('description', p.description)
    db.session.commit()
    return jsonify({'project': p.to_dict()}), 200


@project_bp.route('/<int:pid>', methods=['DELETE'])
@jwt_required()
def delete_project(pid):
    uid = get_jwt_identity()
    p   = Project.query.filter_by(id=pid, user_id=uid).first_or_404()
    try:
        from services.rag.rag_service import delete_project_index
        delete_project_index(pid)
    except Exception:
        pass
    db.session.delete(p)
    db.session.commit()
    return jsonify({'message': 'Project deleted'}), 200


@project_bp.route('/<int:pid>/upload', methods=['POST'])
@jwt_required()
def upload_file(pid):
    uid = get_jwt_identity()
    p   = Project.query.filter_by(id=pid, user_id=uid).first_or_404()

    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    f = request.files['file']
    if not f.filename.lower().endswith('.pdf'):
        return jsonify({'error': 'Only PDF files are allowed'}), 400

    upload_dir = os.path.join(current_app.config['UPLOAD_FOLDER'], str(pid))
    os.makedirs(upload_dir, exist_ok=True)
    filepath = os.path.join(upload_dir, f.filename)
    f.save(filepath)

    db_file = File(project_id=pid, filename=f.filename, file_path=filepath)
    db.session.add(db_file)
    db.session.commit()

    try:
        from services.rag.rag_service import process_pdf
        process_pdf(filepath, pid)
        db_file.is_processed = True
        db.session.commit()
    except Exception as e:
        print(f"[RAG] Processing warning: {e}")
        # Still return success — file is saved even if indexing fails
        db_file.is_processed = False
        db.session.commit()

    return jsonify({'message': 'File uploaded successfully', 'file': db_file.to_dict()}), 201


@project_bp.route('/<int:pid>/files/<int:fid>', methods=['DELETE'])
@jwt_required()
def delete_file(pid, fid):
    uid = get_jwt_identity()
    Project.query.filter_by(id=pid, user_id=uid).first_or_404()
    f = File.query.filter_by(id=fid, project_id=pid).first_or_404()
    if os.path.exists(f.file_path):
        os.remove(f.file_path)
    db.session.delete(f)
    db.session.commit()
    return jsonify({'message': 'File deleted'}), 200
