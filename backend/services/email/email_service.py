"""
Email service using SendGrid API.
Free tier: 100 emails/day — no SMTP needed.
Created for StudyAI by Karim Hasabelnaby
"""
import os
import json
import urllib.request
import urllib.error

BRAND = "StudyAI"
CREATOR = "Karim Hasabelnaby"
ACCENT = "#6c63ff"
SENDGRID_URL = "https://api.sendgrid.com/v3/mail/send"


def _send(to_email, subject, html_body):
    """Send email via SendGrid REST API — no extra library needed."""
    api_key = os.environ.get("SENDGRID_API_KEY", "")
    from_email = os.environ.get("SENDGRID_FROM_EMAIL", "")
    from_name = os.environ.get("SENDGRID_FROM_NAME", BRAND)

    if not api_key:
        print(f"[MAIL] SendGrid not configured — skipping email to {to_email}")
        print(f"[MAIL] Subject: {subject}")
        return

    if not from_email:
        print("[MAIL] SENDGRID_FROM_EMAIL not set — skipping email")
        return

    payload = json.dumps({
        "personalizations": [{
            "to": [{"email": to_email}],
            "subject": subject
        }],
        "from": {"email": from_email, "name": from_name},
        "content": [{"type": "text/html", "value": html_body}]
    }).encode("utf-8")

    req = urllib.request.Request(
        SENDGRID_URL,
        data=payload,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        },
        method="POST"
    )

    try:
        with urllib.request.urlopen(req) as resp:
            print(f"[MAIL] Email sent to {to_email} — status {resp.status}")
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"[MAIL] SendGrid error {e.code}: {body}")
        raise Exception(f"SendGrid error {e.code}: {body}")


def _wrap(title, body_html):
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"/></head>
<body style="margin:0;padding:0;background:#080812;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:40px 20px;">
      <table width="520" cellpadding="0" cellspacing="0"
             style="background:#0e0e1f;border:1px solid rgba(108,99,255,.25);
                    border-radius:16px;overflow:hidden;">
        <tr>
          <td style="background:linear-gradient(135deg,{ACCENT},#ff6b9d);padding:28px 32px;">
            <div style="font-size:24px;font-weight:900;color:#fff;">🎓 {BRAND}</div>
            <div style="color:rgba(255,255,255,.8);font-size:13px;margin-top:4px;">{title}</div>
          </td>
        </tr>
        <tr><td style="padding:32px;">{body_html}</td></tr>
        <tr>
          <td style="padding:16px 32px;border-top:1px solid rgba(255,255,255,.06);
                     text-align:center;font-size:11px;color:#5a5680;font-family:monospace;">
            {BRAND} &middot; Created by {CREATOR}
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body></html>"""


def send_otp(email, name, otp):
    html = _wrap("Email Verification", f"""
      <p style="color:#a09cc0;font-size:15px;">
        Hi <strong style="color:#f0eeff;">{name}</strong>,
      </p>
      <p style="color:#a09cc0;font-size:15px;margin-top:8px;">
        Your StudyAI verification code is:
      </p>
      <div style="text-align:center;margin:28px 0;">
        <span style="display:inline-block;font-size:42px;font-weight:900;
                     letter-spacing:16px;color:{ACCENT};background:#14142a;
                     border:1px solid rgba(108,99,255,.3);border-radius:12px;
                     padding:16px 24px;font-family:monospace;">{otp}</span>
      </div>
      <p style="color:#5a5680;font-size:13px;text-align:center;">
        ⏱ This code expires in
        <strong style="color:#a09cc0;">10 minutes</strong>
      </p>
    """)
    _send(email, f"{BRAND} — Verify Your Email", html)


def send_reset(email, name, token):
    frontend = os.environ.get("FRONTEND_URL", "http://localhost:3000")
    url = f"{frontend}/reset-password?token={token}"
    html = _wrap("Password Reset", f"""
      <p style="color:#a09cc0;font-size:15px;">
        Hi <strong style="color:#f0eeff;">{name}</strong>,
      </p>
      <p style="color:#a09cc0;font-size:15px;margin-top:8px;">
        Click below to reset your password:
      </p>
      <div style="text-align:center;margin:28px 0;">
        <a href="{url}"
           style="display:inline-block;
                  background:linear-gradient(135deg,{ACCENT},#8b83ff);
                  color:#fff;text-decoration:none;padding:14px 32px;
                  border-radius:10px;font-weight:700;font-size:15px;">
          Reset Password →
        </a>
      </div>
      <p style="color:#5a5680;font-size:13px;text-align:center;">
        ⏱ Link expires in <strong style="color:#a09cc0;">1 hour</strong>.<br/>
        If you did not request this, ignore this email.
      </p>
    """)
    _send(email, f"{BRAND} — Reset Your Password", html)


def send_contact_notification(sender_name, sender_email, message):
    admin = os.environ.get("ADMIN_EMAIL", "")
    if not admin:
        print(
            f"[MAIL] ADMIN_EMAIL not set — contact from {sender_name} not forwarded")
        return
    html = _wrap("New Contact Message", f"""
      <p style="color:#a09cc0;">A new message from the contact form:</p>
      <div style="background:#14142a;border:1px solid rgba(108,99,255,.2);
                  border-radius:10px;padding:20px;margin-top:16px;">
        <div style="color:#f0eeff;font-weight:700;margin-bottom:4px;">{sender_name}</div>
        <div style="color:{ACCENT};font-size:13px;margin-bottom:12px;">{sender_email}</div>
        <p style="color:#a09cc0;font-size:14px;line-height:1.7;margin:0;">{message}</p>
      </div>
    """)
    _send(admin, f"{BRAND} Contact: {sender_name}", html)
