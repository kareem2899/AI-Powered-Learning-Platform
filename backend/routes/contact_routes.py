from flask import Blueprint, request, jsonify

contact_bp = Blueprint('contact', __name__)

@contact_bp.route('/', methods=['POST'])
def contact():
    data    = request.get_json() or {}
    name    = data.get('name', '').strip()
    email   = data.get('email', '').strip()
    message = data.get('message', '').strip()

    if not name or not email or not message:
        return jsonify({'error': 'All fields are required'}), 400

    try:
        from services.email.email_service import send_contact_notification
        send_contact_notification(name, email, message)
    except Exception as e:
        print(f"[MAIL] Contact notification failed: {e}")

    return jsonify({'message': "Message sent! We'll get back to you soon."}), 200
