const nodemailer = require('nodemailer');

const port = parseInt(process.env.SMTP_PORT || '587', 10);
const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.example.com',
  port,
  secure,
  auth: process.env.SMTP_USER ? {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  } : undefined,
});

const sendMail = async (opts) => {
  const msg = {
    from: process.env.SMTP_FROM || 'no-reply@example.com',
    ...opts,
  };
  return transport.sendMail(msg);
};

module.exports = { sendMail };
