const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendVerificationEmail = async (email, token) => {
  const url = `${process.env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Verify your TAXORA account',
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#101B35"><h2>Welcome to TAXORA</h2><p>Verify your email address to activate your account.</p><p><a href="${url}" style="display:inline-block;padding:12px 22px;background:#101B35;color:#fff;text-decoration:none;border-radius:6px">Verify email</a></p><p>This link expires in 24 hours.</p></div>`
  });
};

const sendResetPasswordEmail = async (email, token) => {
  const url = `${process.env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Reset your TAXORA password',
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#101B35"><h2>Password reset</h2><p>Use the link below to reset your TAXORA password.</p><p><a href="${url}" style="display:inline-block;padding:12px 22px;background:#101B35;color:#fff;text-decoration:none;border-radius:6px">Reset password</a></p><p>This link expires in one hour.</p></div>`
  });
};

module.exports = { sendVerificationEmail, sendResetPasswordEmail };
