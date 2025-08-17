// server.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const twilio = require('twilio');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serve front-end files
app.use(express.static(path.join(__dirname, 'public')));

// Twilio client
const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID || '', process.env.TWILIO_AUTH_TOKEN || '');

// Nodemailer transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true', // true for 465
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Contact endpoint
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Missing name, email or message' });
    }

    // Compose SMS body (truncate to reasonable length)
    const smsBody = `New contact from ${name} (${email}): ${message.substring(0, 300)}`;

    // Send SMS via Twilio (if configured)
    let smsResult = null;
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM && process.env.NOTIFY_PHONE) {
      smsResult = await twilioClient.messages.create({
        body: smsBody,
        from: process.env.TWILIO_FROM,
        to: process.env.NOTIFY_PHONE
      });
      console.log('Twilio SMS SID:', smsResult && smsResult.sid);
    } else {
      console.warn('Twilio not configured — skipping SMS send.');
    }

    // Send email via SMTP
    const mailOptions = {
      from: `"Arun Tech Website" <${process.env.SMTP_USER}>`,
      to: process.env.TO_EMAIL || process.env.SMTP_USER,
      subject: `Website contact from ${name}`,
      text: `You have a new message from the website contact form.\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
    };

    let mailInfo = null;
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      mailInfo = await transporter.sendMail(mailOptions);
      console.log('Email sent: ', mailInfo && mailInfo.messageId);
    } else {
      console.warn('SMTP not configured — skipping email send.');
    }

    return res.json({ success: true, smsSid: smsResult && smsResult.sid, emailId: mailInfo && mailInfo.messageId });
  } catch (err) {
    console.error('Contact error:', err);
    return res.status(500).json({ error: err.message || 'Server error' });
  }
});

// All other requests -> index.html (so routing works if you open http://localhost:3000)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server started: http://localhost:${PORT}`);
});
