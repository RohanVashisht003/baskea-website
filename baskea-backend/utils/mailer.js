const nodemailer = require('nodemailer');

function isSmtpConfigured() {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  return Boolean(
    host &&
      user &&
      pass &&
      !user.includes('your-email') &&
      !pass.includes('your-app-password') &&
      !pass.includes('your-smtp-key')
  );
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE === 'true' || port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST.trim(),
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASS.replace(/\s+/g, '').trim(),
    },
  });
}

async function sendOwnerOtpEmail({ to, otp, purpose, loginId }) {
  if (!isSmtpConfigured()) {
    const err = new Error(
      'Email OTP service is not configured yet. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in baskea-backend/.env (Gmail App Password or Brevo SMTP).'
    );
    err.statusCode = 503;
    throw err;
  }

  const transporter = createTransporter();
  const isReset = purpose === 'owner_reset';
  const subject = isReset
    ? 'Báskea Owner Portal — Password Reset OTP'
    : 'Báskea Owner Portal — Email Verification OTP';
  const actionText = isReset
    ? 'reset the password for your Báskea Owner Portal account'
    : 'complete creating your Báskea Owner Portal account';

  const fromAddress =
    (process.env.SMTP_FROM || '').trim() ||
    `Báskea Owner Security <${process.env.SMTP_USER.trim()}>`;

  const html = `
    <div style="font-family: Georgia, serif; background: #FAF7F2; padding: 32px; color: #1B3B2B;">
      <div style="max-width: 480px; margin: 0 auto; background: #FFFFFF; border: 1px solid #C5A059; border-radius: 16px; overflow: hidden;">
        <div style="background: #152D21; color: #FAF7F2; padding: 24px 28px;">
          <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #C5A059; font-family: Arial, sans-serif;">
            Báskea Security Verification
          </div>
          <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: bold;">
            ${isReset ? 'Reset Owner Password' : 'Verify Your Owner Email'}
          </h1>
        </div>
        <div style="padding: 28px; font-family: Arial, sans-serif; color: #2F3632; font-size: 14px; line-height: 1.6;">
          <p style="margin-top: 0;">Hello${loginId ? ` <strong>${loginId}</strong>` : ''},</p>
          <p>Use the one-time verification code below to ${actionText}:</p>
          <div style="margin: 24px 0; text-align: center; background: #F4EFE4; border: 1px dashed #C5A059; border-radius: 12px; padding: 18px;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1B3B2B; font-family: monospace;">
              ${otp}
            </span>
          </div>
          <p style="font-size: 12px; color: #6E7370;">
            This OTP is valid for <strong>10 minutes</strong>. Do not share this code with anyone.
            If you did not request this, you can safely ignore this email.
          </p>
        </div>
      </div>
    </div>
  `;

  const text = `Báskea Owner Portal\n\nUse this OTP to ${actionText}: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.`;

  await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html,
  });
}

async function sendCustomerOtpEmail({ to, otp, purpose, fullName, loginId }) {
  if (!isSmtpConfigured()) {
    const err = new Error(
      'Email OTP service is not configured yet. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in baskea-backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const transporter = createTransporter();
  const isReset = purpose === 'customer_reset';
  const subject = isReset
    ? 'Báskea — Password Reset Verification OTP'
    : 'Báskea — Verify Your Email Address';
  const actionText = isReset
    ? 'reset the password for your Báskea member account'
    : 'verify your email and finish creating your Báskea member account';
  const greetingName = fullName || loginId || '';

  const fromAddress =
    (process.env.SMTP_FROM || '').trim() ||
    `Báskea Luxury Gifting <${process.env.SMTP_USER.trim()}>`;

  const html = `
    <div style="font-family: Georgia, serif; background: #FAF7F2; padding: 32px; color: #1B3B2B;">
      <div style="max-width: 480px; margin: 0 auto; background: #FFFFFF; border: 1px solid #C5A059; border-radius: 16px; overflow: hidden;">
        <div style="background: #1B3B2B; color: #FAF7F2; padding: 24px 28px;">
          <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #C5A059; font-family: Arial, sans-serif;">
            Báskea Member Privilege
          </div>
          <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: bold;">
            ${isReset ? 'Reset Your Password' : 'Verify Your Email'}
          </h1>
        </div>
        <div style="padding: 28px; font-family: Arial, sans-serif; color: #2F3632; font-size: 14px; line-height: 1.6;">
          <p style="margin-top: 0;">Namaste${greetingName ? ` <strong>${greetingName}</strong>` : ''},</p>
          <p>Use the one-time verification code below to ${actionText}:</p>
          <div style="margin: 24px 0; text-align: center; background: #F4EFE4; border: 1px dashed #C5A059; border-radius: 12px; padding: 18px;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1B3B2B; font-family: monospace;">
              ${otp}
            </span>
          </div>
          <p style="font-size: 12px; color: #6E7370;">
            This OTP is valid for <strong>10 minutes</strong>. Do not share this code with anyone.
            If you did not request this, you can safely ignore this email.
          </p>
        </div>
      </div>
    </div>
  `;

  const text = `Báskea Luxury Gifting\n\nUse this OTP to ${actionText}: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.`;

  await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text,
    html,
  });
}

async function sendCorporateInquiryEmail({ to, inquiry }) {
  if (!isSmtpConfigured() || !to) return;

  const transporter = createTransporter();
  const fromAddress =
    (process.env.SMTP_FROM || '').trim() ||
    `Báskea Corporate Concierge <${process.env.SMTP_USER.trim()}>`;

  const subject = `New Corporate Catalogue Inquiry (${inquiry.inquiryId}) — ${inquiry.corporateName}`;
  const html = `
    <div style="font-family: Georgia, serif; background: #FAF7F2; padding: 28px; color: #1B3B2B;">
      <div style="max-width: 540px; margin: 0 auto; background: #FFFFFF; border: 1px solid #C5A059; border-radius: 16px; overflow: hidden;">
        <div style="background: #152D21; color: #FAF7F2; padding: 22px 26px;">
          <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #C5A059; font-family: Arial, sans-serif;">
            Báskea Corporate Lead
          </div>
          <h1 style="margin: 6px 0 0; font-size: 20px;">${inquiry.corporateName}</h1>
          <div style="font-size: 12px; color: #D7DFDA; margin-top: 4px; font-family: Arial, sans-serif;">
            Reference: <strong>${inquiry.inquiryId}</strong>
          </div>
        </div>
        <div style="padding: 24px 26px; font-family: Arial, sans-serif; color: #2F3632; font-size: 13px; line-height: 1.65;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 6px 0; color: #6E7370; width: 145px;">Enquiring Person:</td><td style="padding: 6px 0; font-weight: bold;">${inquiry.personName}</td></tr>
            <tr><td style="padding: 6px 0; color: #6E7370;">Corporate Name:</td><td style="padding: 6px 0; font-weight: bold;">${inquiry.corporateName}</td></tr>
            <tr><td style="padding: 6px 0; color: #6E7370;">Phone:</td><td style="padding: 6px 0;">+91 ${inquiry.phone}</td></tr>
            <tr><td style="padding: 6px 0; color: #6E7370;">Email:</td><td style="padding: 6px 0;">${inquiry.email}</td></tr>
            <tr><td style="padding: 6px 0; color: #6E7370;">Estimated Quantity:</td><td style="padding: 6px 0; font-weight: bold; color: #1B3B2B;">${inquiry.quantity}</td></tr>
            <tr><td style="padding: 6px 0; color: #6E7370; vertical-align: top;">Address:</td><td style="padding: 6px 0;">${inquiry.address}</td></tr>
            <tr><td style="padding: 6px 0; color: #6E7370; vertical-align: top;">Requirement:</td><td style="padding: 6px 0;">${inquiry.requirement}</td></tr>
          </table>
        </div>
      </div>
    </div>
  `;

  const text = `New Báskea Corporate Inquiry (${inquiry.inquiryId})\n\nPerson: ${inquiry.personName}\nCompany: ${inquiry.corporateName}\nPhone: +91 ${inquiry.phone}\nEmail: ${inquiry.email}\nQuantity: ${inquiry.quantity}\nAddress: ${inquiry.address}\nRequirement: ${inquiry.requirement}`;

  await transporter.sendMail({
    from: fromAddress,
    to,
    replyTo: inquiry.email,
    subject,
    text,
    html,
  });
}

module.exports = {
  isSmtpConfigured,
  sendOwnerOtpEmail,
  sendCustomerOtpEmail,
  sendCorporateInquiryEmail,
};
