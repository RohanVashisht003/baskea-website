const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const Otp = require('../models/Otp');
const { isSmtpConfigured, sendCustomerOtpEmail } = require('../utils/mailer');

const router = express.Router();

const JWT_SECRET =
  (process.env.JWT_SECRET || '').trim() ||
  'baskea-dev-jwt-secret-change-in-production';
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const LOGIN_ID_REGEX = /^[a-z0-9._-]{3,32}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeLoginId(value) {
  return String(value || '').trim().toLowerCase();
}

function maskEmail(email) {
  const [local = '', domain = ''] = email.split('@');
  if (!domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

function hashOtp(email, purpose, code) {
  return crypto
    .createHash('sha256')
    .update(`${email}:${purpose}:${code}:${JWT_SECRET}`)
    .digest('hex');
}

function safeCompareHex(a, b) {
  const bufA = Buffer.from(String(a || ''), 'hex');
  const bufB = Buffer.from(String(b || ''), 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signCustomerToken(customer) {
  return jwt.sign(
    {
      sub: customer._id.toString(),
      loginId: customer.loginId,
      email: customer.email,
      role: 'customer',
    },
    JWT_SECRET,
    { expiresIn: '14d' }
  );
}

function sanitizeLiveLocation(raw) {
  if (!raw || raw.lat == null || raw.lng == null) {
    return { lat: null, lng: null, mapUrl: '' };
  }
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { lat: null, lng: null, mapUrl: '' };
  }
  return {
    lat,
    lng,
    mapUrl: `https://www.google.com/maps?q=${lat},${lng}`,
  };
}

function formatCustomer(customer) {
  const loc = customer.liveLocation || {};
  return {
    id: customer._id.toString(),
    loginId: customer.loginId,
    fullName: customer.fullName,
    email: customer.email,
    emailVerified: Boolean(customer.emailVerified),
    phone: customer.phone || '',
    address: customer.address || '',
    landmark: customer.landmark || '',
    city: customer.city || '',
    pincode: customer.pincode || '',
    liveLocation:
      loc.lat != null && loc.lng != null
        ? {
            lat: loc.lat,
            lng: loc.lng,
            mapUrl: loc.mapUrl || `https://www.google.com/maps?q=${loc.lat},${loc.lng}`,
          }
        : null,
  };
}

async function requireCustomerAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ success: false, message: 'Unauthorized. Please sign in again.' });
    }
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.role !== 'customer') {
      return res.status(401).json({ success: false, message: 'Invalid session.' });
    }
    const customer = await Customer.findById(payload.sub);
    if (!customer) {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }
    req.customer = customer;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session.' });
  }
}

router.get('/status', (req, res) => {
  res.json({
    success: true,
    smtpConfigured: isSmtpConfigured(),
  });
});

router.post('/register/send-otp', async (req, res) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const loginId = normalizeLoginId(req.body.loginId);
    const email = normalizeEmail(req.body.email);

    if (!fullName) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your full name.',
      });
    }

    if (!LOGIN_ID_REGEX.test(loginId)) {
      return res.status(400).json({
        success: false,
        message:
          'Login ID must be 3–32 characters using only letters, numbers, dots (.), underscores (_), or hyphens (-).',
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const existing = await Customer.findOne({
      $or: [{ loginId }, { email }],
    }).lean();

    if (existing) {
      if (existing.loginId === loginId) {
        return res.status(409).json({
          success: false,
          message: 'This Login ID is already taken. Please choose another.',
        });
      }
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please sign in.',
      });
    }

    const existingOtp = await Otp.findOne({ email, purpose: 'customer_register' });
    if (existingOtp) {
      const elapsed = Date.now() - new Date(existingOtp.lastSentAt).getTime();
      if (elapsed < RESEND_COOLDOWN_MS) {
        const waitSecs = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${waitSecs}s before requesting another OTP.`,
          resendAfterSeconds: waitSecs,
        });
      }
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    await sendCustomerOtpEmail({
      to: email,
      otp: otpCode,
      purpose: 'customer_register',
      fullName,
      loginId,
    });

    const codeHash = hashOtp(email, 'customer_register', otpCode);
    await Otp.findOneAndUpdate(
      { email, purpose: 'customer_register' },
      {
        email,
        purpose: 'customer_register',
        codeHash,
        attempts: 0,
        lastSentAt: new Date(),
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: `Verification OTP sent to ${maskEmail(email)}. Please check your inbox (and spam folder).`,
      maskedEmail: maskEmail(email),
      resendAfterSeconds: 60,
    });
  } catch (err) {
    console.error('Customer register send-otp error:', err);
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || 'Could not send verification OTP email.',
    });
  }
});

router.post('/register/verify', async (req, res) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const loginId = normalizeLoginId(req.body.loginId);
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    const otp = String(req.body.otp || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '').slice(0, 10);
    const address = String(req.body.address || '').trim();
    const city = String(req.body.city || '').trim();
    const pincode = String(req.body.pincode || '').replace(/\D/g, '').slice(0, 6);

    if (!fullName) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }
    if (!LOGIN_ID_REGEX.test(loginId)) {
      return res.status(400).json({ success: false, message: 'Invalid Login ID format.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the 6-digit OTP sent to your email.',
      });
    }

    const otpDoc = await Otp.findOne({ email, purpose: 'customer_register' });
    if (!otpDoc || otpDoc.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired or was not requested. Please request a new OTP.',
      });
    }

    if (otpDoc.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteOne({ _id: otpDoc._id });
      return res.status(429).json({
        success: false,
        message: 'Too many invalid OTP attempts. Please request a new OTP.',
      });
    }

    const expectedHash = hashOtp(email, 'customer_register', otp);
    if (!safeCompareHex(otpDoc.codeHash, expectedHash)) {
      otpDoc.attempts += 1;
      await otpDoc.save();
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - otpDoc.attempts);
      return res.status(400).json({
        success: false,
        message:
          remaining > 0
            ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Too many invalid OTP attempts. Please request a new OTP.',
      });
    }

    const duplicate = await Customer.findOne({
      $or: [{ loginId }, { email }],
    }).lean();
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'An account with this Login ID or email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const customer = await Customer.create({
      loginId,
      fullName,
      email,
      passwordHash,
      emailVerified: true,
      phone,
      address,
      city,
      pincode,
    });

    await Otp.deleteOne({ _id: otpDoc._id });

    const token = signCustomerToken(customer);
    res.status(201).json({
      success: true,
      message: 'Account created and email verified successfully.',
      token,
      customer: formatCustomer(customer),
    });
  } catch (err) {
    console.error('Customer register verify error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Could not complete registration.',
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter both your Login ID / Email and password.',
      });
    }

    const customer = await Customer.findOne({
      $or: [{ loginId: identifier }, { email: identifier }],
    });

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Login ID / Email or password.',
      });
    }

    const matches = await bcrypt.compare(password, customer.passwordHash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Login ID / Email or password.',
      });
    }

    const token = signCustomerToken(customer);
    res.json({
      success: true,
      token,
      customer: formatCustomer(customer),
    });
  } catch (err) {
    console.error('Customer login error:', err);
    res.status(500).json({
      success: false,
      message: 'Unable to sign in right now. Please try again.',
    });
  }
});

router.get('/me', requireCustomerAuth, (req, res) => {
  res.json({
    success: true,
    customer: formatCustomer(req.customer),
  });
});

router.patch('/profile', requireCustomerAuth, async (req, res) => {
  try {
    const customer = req.customer;
    const fullName = String(req.body.fullName || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '').slice(0, 10);
    const address = String(req.body.address || '').trim();
    const landmark = String(req.body.landmark || '').trim();
    const city = String(req.body.city || '').trim();
    const pincode = String(req.body.pincode || '').replace(/\D/g, '').slice(0, 6);
    const liveLocation = sanitizeLiveLocation(req.body.liveLocation);

    if (!fullName) {
      return res.status(400).json({
        success: false,
        message: 'Full name cannot be empty.',
      });
    }
    if (phone && phone.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number must be 10 digits.',
      });
    }

    customer.fullName = fullName;
    customer.phone = phone;
    customer.address = address;
    customer.landmark = landmark;
    customer.city = city;
    customer.pincode = pincode;
    customer.liveLocation = liveLocation;
    await customer.save();

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      customer: formatCustomer(customer),
    });
  } catch (err) {
    console.error('Customer profile update error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Could not update profile.',
    });
  }
});

router.patch('/change-credentials', requireCustomerAuth, async (req, res) => {
  try {
    const customer = req.customer;
    const currentPassword = String(req.body.currentPassword || '');
    const rawNewLoginId =
      req.body.newLoginId !== undefined ? normalizeLoginId(req.body.newLoginId) : '';
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your current password to confirm changes.',
      });
    }

    const matches = await bcrypt.compare(currentPassword, customer.passwordHash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    const changingLoginId = Boolean(rawNewLoginId && rawNewLoginId !== customer.loginId);
    const changingPassword = Boolean(newPassword);

    if (!changingLoginId && !changingPassword) {
      return res.status(400).json({
        success: false,
        message: 'Enter a new Login ID or a new password to update.',
      });
    }

    if (changingLoginId) {
      if (!LOGIN_ID_REGEX.test(rawNewLoginId)) {
        return res.status(400).json({
          success: false,
          message:
            'Login ID must be 3–32 characters using only letters, numbers, dots (.), underscores (_), or hyphens (-).',
        });
      }
      const existing = await Customer.findOne({
        loginId: rawNewLoginId,
        _id: { $ne: customer._id },
      }).lean();
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'That Login ID is already taken.',
        });
      }
      customer.loginId = rawNewLoginId;
    }

    if (changingPassword) {
      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters long.',
        });
      }
      customer.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    await customer.save();
    const token = signCustomerToken(customer);

    res.json({
      success: true,
      message: 'Login ID & password updated successfully.',
      token,
      customer: formatCustomer(customer),
    });
  } catch (err) {
    console.error('Customer change-credentials error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Could not update credentials.',
    });
  }
});

router.post('/forgot-password/send-otp', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || '').trim().toLowerCase();
    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your Login ID or registered email.',
      });
    }

    const customer = await Customer.findOne({
      $or: [{ loginId: identifier }, { email: identifier }],
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'No account found with that Login ID or email.',
      });
    }

    const existingOtp = await Otp.findOne({
      email: customer.email,
      purpose: 'customer_reset',
    });
    if (existingOtp) {
      const elapsed = Date.now() - new Date(existingOtp.lastSentAt).getTime();
      if (elapsed < RESEND_COOLDOWN_MS) {
        const waitSecs = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
        return res.status(429).json({
          success: false,
          message: `Please wait ${waitSecs}s before requesting another reset OTP.`,
          resendAfterSeconds: waitSecs,
        });
      }
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    await sendCustomerOtpEmail({
      to: customer.email,
      otp: otpCode,
      purpose: 'customer_reset',
      fullName: customer.fullName,
      loginId: customer.loginId,
    });

    const codeHash = hashOtp(customer.email, 'customer_reset', otpCode);
    await Otp.findOneAndUpdate(
      { email: customer.email, purpose: 'customer_reset' },
      {
        email: customer.email,
        purpose: 'customer_reset',
        codeHash,
        attempts: 0,
        lastSentAt: new Date(),
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: `Password reset OTP sent to ${maskEmail(customer.email)}.`,
      maskedEmail: maskEmail(customer.email),
      resendAfterSeconds: 60,
    });
  } catch (err) {
    console.error('Customer forgot-password send-otp error:', err);
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || 'Could not send password reset OTP email.',
    });
  }
});

router.post('/forgot-password/reset', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || '').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();
    const newPassword = String(req.body.newPassword || '');

    if (!identifier) {
      return res.status(400).json({
        success: false,
        message: 'Login ID or email is required.',
      });
    }
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the 6-digit OTP sent to your email.',
      });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    const customer = await Customer.findOne({
      $or: [{ loginId: identifier }, { email: identifier }],
    });
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
    }

    const otpDoc = await Otp.findOne({
      email: customer.email,
      purpose: 'customer_reset',
    });
    if (!otpDoc || otpDoc.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Reset OTP has expired or was not requested. Please request a new OTP.',
      });
    }

    if (otpDoc.attempts >= MAX_OTP_ATTEMPTS) {
      await Otp.deleteOne({ _id: otpDoc._id });
      return res.status(429).json({
        success: false,
        message: 'Too many invalid OTP attempts. Please request a new reset OTP.',
      });
    }

    const expectedHash = hashOtp(customer.email, 'customer_reset', otp);
    if (!safeCompareHex(otpDoc.codeHash, expectedHash)) {
      otpDoc.attempts += 1;
      await otpDoc.save();
      const remaining = Math.max(0, MAX_OTP_ATTEMPTS - otpDoc.attempts);
      return res.status(400).json({
        success: false,
        message:
          remaining > 0
            ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Too many invalid OTP attempts. Please request a new reset OTP.',
      });
    }

    customer.passwordHash = await bcrypt.hash(newPassword, 12);
    await customer.save();
    await Otp.deleteOne({ _id: otpDoc._id });

    res.json({
      success: true,
      message: 'Password updated successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    console.error('Customer forgot-password reset error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Could not reset password.',
    });
  }
});

router.requireCustomerAuth = requireCustomerAuth;
module.exports = router;
