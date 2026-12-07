const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Owner = require('../models/Owner');
const Otp = require('../models/Otp');
const { isSmtpConfigured, sendOwnerOtpEmail } = require('../utils/mailer');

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

function signOwnerToken(owner) {
  return jwt.sign(
    {
      sub: owner._id.toString(),
      loginId: owner.loginId,
      email: owner.email,
      role: 'owner',
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function formatOwner(owner) {
  return {
    id: owner._id.toString(),
    loginId: owner.loginId,
    email: owner.email,
  };
}

function checkSetupKey(providedKey) {
  const requiredKey = (process.env.OWNER_SETUP_KEY || '').trim();
  if (!requiredKey) return true;
  return String(providedKey || '').trim() === requiredKey;
}

async function canRegisterOwner(providedSetupKey) {
  const count = await Owner.countDocuments();
  const requiredKey = (process.env.OWNER_SETUP_KEY || '').trim();
  if (count === 0) {
    return requiredKey
      ? { allowed: checkSetupKey(providedSetupKey), status: 403, message: 'Invalid Owner Setup Key.' }
      : { allowed: true };
  }
  if (!requiredKey) {
    return {
      allowed: false,
      status: 403,
      message: 'An owner account is already configured. Only the store owner can sign in.',
    };
  }
  if (!checkSetupKey(providedSetupKey)) {
    return { allowed: false, status: 403, message: 'Invalid Owner Setup Key.' };
  }
  return { allowed: true };
}

async function requireOwnerAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ success: false, message: 'Unauthorized. Please sign in again.' });
    }
    const payload = jwt.verify(token, JWT_SECRET);
    const owner = await Owner.findById(payload.sub);
    if (!owner) {
      return res.status(401).json({ success: false, message: 'Session expired. Please sign in again.' });
    }
    req.owner = owner;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session.' });
  }
}

router.get('/status', async (req, res) => {
  try {
    const count = await Owner.countDocuments();
    const hasSetupKey = Boolean((process.env.OWNER_SETUP_KEY || '').trim());
    res.json({
      success: true,
      hasOwner: count > 0,
      canRegister: count === 0 || hasSetupKey,
      smtpConfigured: isSmtpConfigured(),
      requiresSetupKey: hasSetupKey,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/register/send-otp', async (req, res) => {
  try {
    const loginId = normalizeLoginId(req.body.loginId);
    const email = normalizeEmail(req.body.email);

    const regCheck = await canRegisterOwner(req.body.setupKey);
    if (!regCheck.allowed) {
      return res.status(regCheck.status || 403).json({
        success: false,
        message: regCheck.message,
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

    const existingOwner = await Owner.findOne({
      $or: [{ loginId }, { email }],
    }).lean();

    if (existingOwner) {
      if (existingOwner.loginId === loginId) {
        return res.status(409).json({
          success: false,
          message: 'This Login ID is already registered. Choose another or sign in.',
        });
      }
      return res.status(409).json({
        success: false,
        message: 'An owner account with this email already exists. Please sign in.',
      });
    }

    const existingOtp = await Otp.findOne({ email, purpose: 'owner_register' });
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
    await sendOwnerOtpEmail({
      to: email,
      otp: otpCode,
      purpose: 'owner_register',
      loginId,
    });

    const codeHash = hashOtp(email, 'owner_register', otpCode);
    await Otp.findOneAndUpdate(
      { email, purpose: 'owner_register' },
      {
        email,
        purpose: 'owner_register',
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
    console.error('Owner register send-otp error:', err);
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || 'Could not send verification OTP email.',
    });
  }
});

router.post('/register/verify', async (req, res) => {
  try {
    const loginId = normalizeLoginId(req.body.loginId);
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    const otp = String(req.body.otp || '').trim();

    const regCheck = await canRegisterOwner(req.body.setupKey);
    if (!regCheck.allowed) {
      return res.status(regCheck.status || 403).json({
        success: false,
        message: regCheck.message,
      });
    }

    if (!LOGIN_ID_REGEX.test(loginId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Login ID format.',
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address.',
      });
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

    const otpDoc = await Otp.findOne({ email, purpose: 'owner_register' });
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

    const expectedHash = hashOtp(email, 'owner_register', otp);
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

    const duplicate = await Owner.findOne({
      $or: [{ loginId }, { email }],
    }).lean();
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'An owner account with this Login ID or email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const owner = await Owner.create({
      loginId,
      email,
      passwordHash,
      emailVerified: true,
    });

    await Otp.deleteOne({ _id: otpDoc._id });

    const token = signOwnerToken(owner);
    res.status(201).json({
      success: true,
      message: 'Owner account created and verified successfully.',
      token,
      owner: formatOwner(owner),
    });
  } catch (err) {
    console.error('Owner register verify error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Could not complete owner registration.',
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

    const owner = await Owner.findOne({
      $or: [{ loginId: identifier }, { email: identifier }],
    });

    if (!owner) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Login ID / Email or password.',
      });
    }

    const matches = await bcrypt.compare(password, owner.passwordHash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid Login ID / Email or password.',
      });
    }

    const token = signOwnerToken(owner);
    res.json({
      success: true,
      token,
      owner: formatOwner(owner),
    });
  } catch (err) {
    console.error('Owner login error:', err);
    res.status(500).json({
      success: false,
      message: 'Unable to sign in right now. Please try again.',
    });
  }
});

router.get('/me', requireOwnerAuth, async (req, res) => {
  res.json({
    success: true,
    owner: formatOwner(req.owner),
  });
});

router.patch('/change-credentials', requireOwnerAuth, async (req, res) => {
  try {
    const owner = req.owner;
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

    const matches = await bcrypt.compare(currentPassword, owner.passwordHash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    const changingLoginId = Boolean(rawNewLoginId && rawNewLoginId !== owner.loginId);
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
      const existing = await Owner.findOne({
        loginId: rawNewLoginId,
        _id: { $ne: owner._id },
      }).lean();
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'That Login ID is already in use.',
        });
      }
      owner.loginId = rawNewLoginId;
    }

    if (changingPassword) {
      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters long.',
        });
      }
      owner.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    await owner.save();
    const token = signOwnerToken(owner);

    res.json({
      success: true,
      message: 'Owner login credentials updated successfully.',
      token,
      owner: formatOwner(owner),
    });
  } catch (err) {
    console.error('Owner change-credentials error:', err);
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
        message: 'Please enter your Owner Login ID or registered email.',
      });
    }

    const owner = await Owner.findOne({
      $or: [{ loginId: identifier }, { email: identifier }],
    });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'No owner account found with that Login ID or email.',
      });
    }

    const existingOtp = await Otp.findOne({
      email: owner.email,
      purpose: 'owner_reset',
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
    await sendOwnerOtpEmail({
      to: owner.email,
      otp: otpCode,
      purpose: 'owner_reset',
      loginId: owner.loginId,
    });

    const codeHash = hashOtp(owner.email, 'owner_reset', otpCode);
    await Otp.findOneAndUpdate(
      { email: owner.email, purpose: 'owner_reset' },
      {
        email: owner.email,
        purpose: 'owner_reset',
        codeHash,
        attempts: 0,
        lastSentAt: new Date(),
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: `Password reset OTP sent to ${maskEmail(owner.email)}.`,
      maskedEmail: maskEmail(owner.email),
      resendAfterSeconds: 60,
    });
  } catch (err) {
    console.error('Owner forgot-password send-otp error:', err);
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

    const owner = await Owner.findOne({
      $or: [{ loginId: identifier }, { email: identifier }],
    });

    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'Owner account not found.',
      });
    }

    const otpDoc = await Otp.findOne({
      email: owner.email,
      purpose: 'owner_reset',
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

    const expectedHash = hashOtp(owner.email, 'owner_reset', otp);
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

    owner.passwordHash = await bcrypt.hash(newPassword, 12);
    await owner.save();
    await Otp.deleteOne({ _id: otpDoc._id });

    res.json({
      success: true,
      message: 'Password reset successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    console.error('Owner forgot-password reset error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Could not reset password.',
    });
  }
});

router.requireOwnerAuth = requireOwnerAuth;
module.exports = router;
