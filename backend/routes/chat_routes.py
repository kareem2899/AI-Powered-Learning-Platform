from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.models import Project, Chat, Message
import traceback

chat_bp = Blueprint('chats', __name__)


def _check_feature(key):
    from models.models import Setting
    s = Setting.query.filter_by(key=f'feature_{key}').first()
    return (s is None) or (s.value not in ('false', '0'))


def _own_chat(chat_id, user_id):
    chat = Chat.query.get_or_404(chat_id)
    Project.query.filter_by(id=chat.project_id, user_id=user_id).first_or_404()
    return chat


@chat_bp.route('/project/<int:pid>', methods=['GET'])
@jwt_required()
def get_chats(pid):
    uid = get_jwt_identity()
    Project.query.filter_by(id=pid, user_id=uid).first_or_404()
    chats = Chat.query.filter_by(project_id=pid).order_by(
        Chat.created_at.desc()).all()
    return jsonify({'chats': [c.to_dict() for c in chats]}), 200


@chat_bp.route('/project/<int:pid>', methods=['POST'])
@jwt_required()
def create_chat(pid):
    if not _check_feature('use_chat'):
        return jsonify({'error': 'Chat is disabled. Contact the support team.'}), 403
    uid = get_jwt_identity()
    Project.query.filter_by(id=pid, user_id=uid).first_or_404()
    data = request.get_json() or {}
    chat = Chat(project_id=pid, title=data.get('title', 'New Chat'))
    db.session.add(chat)
    db.session.commit()
    return jsonify({'chat': chat.to_dict()}), 201


@chat_bp.route('/<int:chat_id>', methods=['GET'])
@jwt_required()
def get_chat(chat_id):
    uid = get_jwt_identity()
    chat = _own_chat(chat_id, uid)
    msgs = Message.query.filter_by(
        chat_id=chat_id).order_by(Message.timestamp).all()
    return jsonify({'chat': chat.to_dict(), 'messages': [m.to_dict() for m in msgs]}), 200


@chat_bp.route('/<int:chat_id>/message', methods=['POST'])
@jwt_required()
def send_message(chat_id):
    if not _check_feature('use_chat'):
        return jsonify({'error': 'Chat is disabled. Contact the support team.'}), 403
    uid = get_jwt_identity()
    chat = _own_chat(chat_id, uid)

    data = request.get_json() or {}
    question = data.get('message', '').strip()
    if not question:
        return jsonify({'error': 'Message cannot be empty'}), 400

    # Save user message
    user_msg = Message(chat_id=chat_id, role='user', content=question)
    db.session.add(user_msg)
    if chat.title == 'New Chat':
        chat.title = question[:60] + ('…' if len(question) > 60 else '')
    db.session.commit()

    # Build history
    history_rows = Message.query.filter_by(chat_id=chat_id)\
        .order_by(Message.timestamp).all()[:-1][-8:]
    history = [{'role': m.role, 'content': m.content} for m in history_rows]

    # Call RAG — catch ALL exceptions and print full traceback
    answer = None
    try:
        from services.rag.rag_service import query_rag
        answer = query_rag(question, chat.project_id, history)
        print(f"[CHAT] Got answer: {answer[:80]!r}")
    except Exception as e:
        full_tb = traceback.format_exc()
        print(f"[CHAT] RAG ERROR:\n{full_tb}")
        answer = f"⚠️ Error: {str(e)}\n\nFull traceback printed in backend terminal."

    ai_msg = Message(chat_id=chat_id, role='assistant', content=answer)
    db.session.add(ai_msg)
    db.session.commit()

    return jsonify({'message': ai_msg.to_dict()}), 200


@chat_bp.route('/<int:chat_id>', methods=['PUT'])
@jwt_required()
def rename_chat(chat_id):
    uid = get_jwt_identity()
    chat = _own_chat(chat_id, uid)
    data = request.get_json() or {}
    chat.title = data.get('title', chat.title).strip() or chat.title
    db.session.commit()
    return jsonify({'chat': chat.to_dict()}), 200


@chat_bp.route('/<int:chat_id>/clear', methods=['POST'])
@jwt_required()
def clear_chat(chat_id):
    uid = get_jwt_identity()
    _own_chat(chat_id, uid)
    Message.query.filter_by(chat_id=chat_id).delete()
    db.session.commit()
    return jsonify({'message': 'Chat cleared'}), 200


@chat_bp.route('/<int:chat_id>', methods=['DELETE'])
@jwt_required()
def delete_chat(chat_id):
    uid = get_jwt_identity()
    chat = _own_chat(chat_id, uid)
    db.session.delete(chat)
    db.session.commit()
    return jsonify({'message': 'Chat deleted'}), 200
