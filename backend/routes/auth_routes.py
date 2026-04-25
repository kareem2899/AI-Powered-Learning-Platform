from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from extensions import db
from models.models import User
from datetime import datetime, timedelta
import secrets, random, string

auth_bp = Blueprint('auth', __name__)

def _otp(): return ''.join(random.choices(string.digits, k=6))

def _send_otp(email, name, otp):
    try:
        from services.email.email_service import send_otp
        send_otp(email, name, otp)
    except Exception as e:
        print(f"[MAIL] OTP send failed: {e}")

def _send_reset(email, name, token):
    try:
        from services.email.email_service import send_reset
        send_reset(email, name, token)
    except Exception as e:
        print(f"[MAIL] Reset send failed: {e}")


@auth_bp.route('/register', methods=['POST'])
def register():
    data     = request.get_json() or {}
    name     = data.get('name', '').strip()
    email    = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not name or not email or not password:
        return jsonify({'error': 'All fields required'}), 400
    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already registered'}), 409

    user = User(name=name, email=email)
    user.set_password(password)
    otp = _otp()
    user.otp         = otp
    user.otp_expires = datetime.utcnow() + timedelta(minutes=10)
    db.session.add(user)
    db.session.commit()

    _send_otp(email, name, otp)
    print(f"[DEV] OTP for {email}: {otp}")   # always printed so you can verify without email

    return jsonify({'message': 'Registered! Check your email for OTP (also printed in backend console).', 'user_id': user.id}), 201


@auth_bp.route('/verify-otp', methods=['POST'])
def verify_otp():
    data  = request.get_json() or {}
    email = data.get('email', '').lower()
    otp   = data.get('otp', '').strip()

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'error': 'User not found'}), 404
    if user.is_verified:
        return jsonify({'message': 'Already verified'}), 200
    if user.otp != otp:
        return jsonify({'error': 'Invalid OTP'}), 400
    if datetime.utcnow() > user.otp_expires:
        return jsonify({'error': 'OTP expired — request a new one'}), 400

    user.is_verified = True
    user.otp         = None
    db.session.commit()
    return jsonify({'message': 'Email verified! You can now log in.'}), 200


@auth_bp.route('/resend-otp', methods=['POST'])
def resend_otp():
    data  = request.get_json() or {}
    email = data.get('email', '').lower()
    user  = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'error': 'User not found'}), 404

    otp = _otp()
    user.otp         = otp
    user.otp_expires = datetime.utcnow() + timedelta(minutes=10)
    db.session.commit()

    _send_otp(email, user.name, otp)
    print(f"[DEV] Resent OTP for {email}: {otp}")
    return jsonify({'message': 'OTP resent!'}), 200


@auth_bp.route('/login', methods=['POST'])
def login():
    data     = request.get_json() or {}
    email    = data.get('email', '').lower()
    password = data.get('password', '')

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid email or password'}), 401
    if not user.is_verified:
        return jsonify({'error': 'Email not verified. Check your inbox or resend OTP.', 'needs_verification': True, 'email': email}), 403
    if user.is_blocked:
        return jsonify({'error': 'Your account has been blocked. Contact support.'}), 403

    token = create_access_token(identity=str(user.id))
    return jsonify({'token': token, 'user': user.to_dict()}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def me():
    user = User.query.get(get_jwt_identity())
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'user': user.to_dict()}), 200


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    data  = request.get_json() or {}
    email = data.get('email', '').lower()
    user  = User.query.filter_by(email=email).first()
    if user:
        token            = secrets.token_urlsafe(32)
        user.reset_token  = token
        user.reset_expires = datetime.utcnow() + timedelta(hours=1)
        db.session.commit()
        _send_reset(email, user.name, token)
        print(f"[DEV] Reset token for {email}: {token}")
    return jsonify({'message': 'If that email exists, a reset link was sent.'}), 200


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    data     = request.get_json() or {}
    token    = data.get('token', '')
    password = data.get('password', '')
    user = User.query.filter_by(reset_token=token).first()
    if not user or datetime.utcnow() > user.reset_expires:
        return jsonify({'error': 'Invalid or expired reset link'}), 400
    user.set_password(password)
    user.reset_token = None
    db.session.commit()
    return jsonify({'message': 'Password reset successful!'}), 200
