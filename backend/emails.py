"""Email notifications via Emergent-managed Resend proxy."""
import os
import html as _html
import logging
import httpx

logger = logging.getLogger("pb.emails")

EMAIL_BASE_URL = "https://integrations.emergentagent.com"
EMAIL_KEY = os.environ.get("EMERGENT_EMAIL_KEY", "")
EMAIL_FROM_NAME = os.environ.get("EMAIL_FROM_NAME", "PB Enterprise")
OWNER_EMAIL = os.environ.get("OWNER_EMAIL", "thepbenterprise.official@gmail.com")


async def send_email(to: str, subject: str, html: str, reply_to: str | None = None) -> bool:
    """Send email via Emergent proxy. Returns True on success, False on failure (never raises)."""
    if not EMAIL_KEY:
        logger.warning("EMERGENT_EMAIL_KEY not configured – skipping email send")
        return False
    payload = {
        "to": [to],
        "subject": subject,
        "html": html,
        "from_name": EMAIL_FROM_NAME,
    }
    if reply_to:
        payload["contact_email"] = reply_to
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"{EMAIL_BASE_URL}/api/v1/email/send",
                headers={"X-Email-Key": EMAIL_KEY},
                json=payload,
            )
        if resp.status_code >= 400:
            logger.error("email proxy %s: %s", resp.status_code, resp.text[:400])
            return False
        return True
    except Exception as exc:
        logger.exception("email send failed: %s", exc)
        return False


def contact_email_html(name: str, email: str, phone: str, subject: str, message: str) -> str:
    e = _html.escape
    return f"""
    <table style='width:100%;background:#FFF8F5;padding:24px;font-family:Arial,sans-serif;color:#3D312C'>
      <tr><td>
        <table style='max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden'>
          <tr><td style='background:#3D312C;padding:20px 24px;color:#fff'>
            <div style='font-size:12px;letter-spacing:3px;color:#C9A66B'>NEW ENQUIRY</div>
            <div style='font-size:22px;margin-top:6px'>{e(subject) or 'Website contact form'}</div>
          </td></tr>
          <tr><td style='padding:24px'>
            <p style='margin:0 0 8px'><b>Name:</b> {e(name)}</p>
            <p style='margin:0 0 8px'><b>Email:</b> {e(email)}</p>
            <p style='margin:0 0 8px'><b>Phone:</b> {e(phone) or '-'}</p>
            <p style='margin:16px 0 8px;color:#3D312C;font-weight:bold'>Message</p>
            <p style='margin:0;color:#3D312C;line-height:1.6;white-space:pre-wrap'>{e(message)}</p>
          </td></tr>
          <tr><td style='background:#F5D7DE;padding:16px 24px;font-size:12px;color:#3D312C'>
            Reply directly to this email to reach the customer.
          </td></tr>
        </table>
      </td></tr>
    </table>
    """


def booking_email_html(customer: str, service: str, date: str, time: str, notes: str = "") -> str:
    e = _html.escape
    return f"""
    <table style='width:100%;background:#FFF8F5;padding:24px;font-family:Arial,sans-serif;color:#3D312C'>
      <tr><td>
        <table style='max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden'>
          <tr><td style='background:#3D312C;padding:20px 24px;color:#fff'>
            <div style='font-size:12px;letter-spacing:3px;color:#C9A66B'>NEW BOOKING</div>
            <div style='font-size:22px;margin-top:6px'>{e(service)}</div>
          </td></tr>
          <tr><td style='padding:24px'>
            <p style='margin:0 0 8px'><b>Customer:</b> {e(customer)}</p>
            <p style='margin:0 0 8px'><b>Date:</b> {e(date)}</p>
            <p style='margin:0 0 8px'><b>Time:</b> {e(time)}</p>
            {f"<p style='margin:16px 0 0;color:#3D312C/60'><b>Notes:</b> {e(notes)}</p>" if notes else ''}
          </td></tr>
        </table>
      </td></tr>
    </table>
    """


def order_email_html(name: str, phone: str, address: str, items_rows: str, total: float, whatsapp_link: str) -> str:
    e = _html.escape
    # items_rows is trusted (built server-side from escaped values in create_order)
    return f"""
    <table style='width:100%;background:#FFF8F5;padding:24px;font-family:Arial,sans-serif;color:#3D312C'>
      <tr><td>
        <table style='max-width:640px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden'>
          <tr><td style='background:#3D312C;padding:20px 24px;color:#fff'>
            <div style='font-size:12px;letter-spacing:3px;color:#C9A66B'>NEW ORDER (WHATSAPP)</div>
            <div style='font-size:22px;margin-top:6px'>{e(name)}</div>
          </td></tr>
          <tr><td style='padding:24px'>
            <p style='margin:0 0 8px'><b>Phone:</b> {e(phone) or '-'}</p>
            <p style='margin:0 0 8px'><b>Address:</b> {e(address) or '-'}</p>
            <table style='width:100%;border-collapse:collapse;margin-top:12px'>
              <tr style='background:#F5D7DE'><th style='padding:8px;text-align:left'>Item</th><th style='padding:8px;text-align:right'>Qty</th><th style='padding:8px;text-align:right'>Price</th></tr>
              {items_rows}
              <tr><td colspan='2' style='padding:8px;text-align:right;font-weight:bold'>Total</td><td style='padding:8px;text-align:right;font-weight:bold;color:#C9A66B'>₹{total:.0f}</td></tr>
            </table>
            <p style='margin-top:20px'><a href='{e(whatsapp_link)}' style='background:#25D366;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold'>Open in WhatsApp</a></p>
          </td></tr>
        </table>
      </td></tr>
    </table>
    """
