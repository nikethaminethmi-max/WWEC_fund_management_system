from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage
from email.utils import formatdate

log = logging.getLogger("wwec")


class Mailer:
    def __init__(self, config):
        self.c = config

    def is_configured(self) -> bool:
        return bool(self.c.mail_host and self.c.mail_username)

    def send_password_reset_code(self, to_email: str, customer_name: str, code: str) -> bool:
        if not self.is_configured():
            log.warning("SMTP not configured (MAIL_HOST / MAIL_USERNAME); skipping password reset email.")
            return False
        try:
            msg = EmailMessage()
            msg["From"] = self.c.mail_from
            msg["To"] = to_email
            msg["Date"] = formatdate(localtime=True)
            msg["Subject"] = "WWEC Customer Portal - Password Reset Verification Code"
            msg.set_content(
                f"Hello {customer_name},\n\n"
                "We received a request to reset your WWEC Customer Portal password.\n\n"
                f"Your 6-digit verification code is: {code}\n"
                "This code will expire in 10 minutes.\n\n"
                "If you did not request a password reset, you can safely ignore this email.\n\n"
                "World Wide Engineering & Constructions (Pvt) Ltd\n"
            )
            log.info(
                "SMTP debug -> host=%s port=%s user=%s from=%s to=%s",
                self.c.mail_host,
                self.c.mail_port,
                self.c.mail_username,
                self.c.mail_from,
                to_email,
            )
            with smtplib.SMTP(self.c.mail_host, self.c.mail_port, timeout=15) as smtp:
                smtp.starttls()
                smtp.login(self.c.mail_username, self.c.mail_password)
                refused = smtp.send_message(msg)
            if refused:
                log.error("SMTP refused recipients for password reset email: %s", refused)
                return False
            log.info("Password reset email accepted by SMTP for %s via %s", to_email, self.c.mail_host)
            return True
        except Exception as exc:  # network/auth problems must never break the API call
            log.error("Failed to send password reset email via SMTP: %s", exc)
            return False