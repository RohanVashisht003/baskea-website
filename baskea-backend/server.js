require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const Order = require('./models/Order');
const Owner = require('./models/Owner');
const Customer = require('./models/Customer');
const CorporateInquiry = require('./models/CorporateInquiry');
const Product = require('./models/Product');
const { sendCorporateInquiryEmail } = require('./utils/mailer');
const ownerAuthRoutes = require('./routes/ownerAuth');
const customerAuthRoutes = require('./routes/customerAuth');

const JWT_SECRET =
  (process.env.JWT_SECRET || '').trim() ||
  'baskea-dev-jwt-secret-change-in-production';

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);

const smallJsonParser = express.json({ limit: '150kb' });
const largeJsonParser = express.json({ limit: '8mb' });
app.use((req, res, next) => {
  if (req.path.startsWith('/api/products')) {
    return largeJsonParser(req, res, next);
  }
  return smallJsonParser(req, res, next);
});

const generalApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests right now. Please wait a minute and try again.',
  },
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 7,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many OTP requests (max 7 per 15 minutes). Please try again after 15 minutes.',
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many sign-in attempts. Please wait 15 minutes before trying again.',
  },
});

const catalogueLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 7,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many catalogue requests (max 7 per hour). Please try again later.',
  },
});

const orderCreateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many order submissions in a short time. Please wait a few minutes.',
  },
});

app.use('/api', generalApiLimiter);
app.use(
  [
    '/api/owner/register/send-otp',
    '/api/owner/forgot-password/send-otp',
    '/api/customer/register/send-otp',
    '/api/customer/forgot-password/send-otp',
  ],
  otpLimiter
);
app.use(
  [
    '/api/owner/login',
    '/api/owner/register/verify',
    '/api/owner/forgot-password/reset',
    '/api/customer/login',
    '/api/customer/register/verify',
    '/api/customer/forgot-password/reset',
  ],
  authLimiter
);

app.use('/api/owner', ownerAuthRoutes);
app.use('/api/customer', customerAuthRoutes);

app.get('/', (req, res) => {
  res.json({ ok: true, service: 'Báskea Luxury Gifting API' });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected for Baskea'))
  .catch((err) => console.error('MongoDB connection error:', err));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, dbState: mongoose.connection.readyState });
});

function parseNominatimPlace(data, lat, lon) {
  const a = data?.address || {};
  const mapUrl = `https://www.google.com/maps?q=${lat},${lon}`;

  const addressParts = [
    a.house_number,
    a.road || a.pedestrian || a.residential,
    a.neighbourhood || a.suburb || a.city_district || a.quarter,
  ].filter(Boolean);

  const landmarkCandidate =
    a.amenity ||
    a.shop ||
    a.building ||
    a.tourism ||
    a.leisure ||
    a.office ||
    a.public_building ||
    (data?.name && !addressParts.includes(data.name) ? data.name : '');

  const city =
    a.city || a.town || a.village || a.state_district || a.county || a.state || '';
  const pincode = String(a.postcode || '').replace(/\D/g, '').slice(0, 6);

  return {
    address:
      addressParts.join(', ') ||
      (data?.display_name || '').split(',').slice(0, 3).join(', ').trim(),
    landmark: landmarkCandidate ? `Near ${landmarkCandidate}` : '',
    city,
    pincode,
    displayName: data?.display_name || '',
    liveLocation: { lat, lng: lon, mapUrl },
  };
}

async function reverseGeocodeCoords(lat, lon) {
  const mapUrl = `https://www.google.com/maps?q=${lat},${lon}`;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&addressdetails=1&zoom=18`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'BaskeaLuxuryGifting/1.0 (concierge@baskea.in)',
        'Accept-Language': 'en',
      },
    });
    if (!response.ok) {
      return {
        address: '',
        landmark: '',
        city: '',
        pincode: '',
        displayName: '',
        liveLocation: { lat, lng: lon, mapUrl },
      };
    }
    const data = await response.json();
    return parseNominatimPlace(data, lat, lon);
  } catch (err) {
    console.error('Reverse geocode error:', err.message);
    return {
      address: '',
      landmark: '',
      city: '',
      pincode: '',
      displayName: '',
      liveLocation: { lat, lng: lon, mapUrl },
    };
  }
}

app.get('/api/location/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({
      success: false,
      message: 'Valid latitude and longitude are required.',
    });
  }
  const result = await reverseGeocodeCoords(lat, lon);
  res.json({ success: true, source: 'gps', ...result });
});

app.get('/api/location/ip', async (req, res) => {
  try {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const isPrivateIp =
      !forwarded ||
      forwarded === '::1' ||
      forwarded.startsWith('127.') ||
      forwarded.startsWith('192.168.') ||
      forwarded.startsWith('10.') ||
      forwarded.startsWith('::ffff:127.');

    const lookupIp = isPrivateIp ? '' : forwarded;

    let lat = null;
    let lon = null;
    let ipCity = '';
    let ipPostal = '';
    let ipRegion = '';

    try {
      const r1 = await fetch(`https://ipwho.is/${encodeURIComponent(lookupIp)}`, {
        headers: { 'User-Agent': 'BaskeaLuxuryGifting/1.0' },
      });
      const d1 = await r1.json();
      if (d1 && d1.success && Number.isFinite(Number(d1.latitude)) && Number.isFinite(Number(d1.longitude))) {
        lat = Number(Number(d1.latitude).toFixed(6));
        lon = Number(Number(d1.longitude).toFixed(6));
        ipCity = d1.city || '';
        ipPostal = String(d1.postal || '').replace(/\D/g, '').slice(0, 6);
        ipRegion = d1.region || '';
      }
    } catch {
      // Fall through to secondary IP provider
    }

    if (lat == null || lon == null) {
      const r2 = await fetch(
        `http://ip-api.com/json/${encodeURIComponent(lookupIp)}?fields=status,lat,lon,city,regionName,zip`
      );
      const d2 = await r2.json();
      if (d2 && d2.status === 'success' && Number.isFinite(Number(d2.lat)) && Number.isFinite(Number(d2.lon))) {
        lat = Number(Number(d2.lat).toFixed(6));
        lon = Number(Number(d2.lon).toFixed(6));
        ipCity = d2.city || '';
        ipPostal = String(d2.zip || '').replace(/\D/g, '').slice(0, 6);
        ipRegion = d2.regionName || '';
      }
    }

    if (lat == null || lon == null) {
      return res.status(503).json({
        success: false,
        message: 'Could not detect network location right now. Please search your area below.',
      });
    }

    const enriched = await reverseGeocodeCoords(lat, lon);
    res.json({
      success: true,
      source: 'network',
      address: enriched.address || [ipCity, ipRegion].filter(Boolean).join(', '),
      landmark: enriched.landmark || '',
      city: enriched.city || ipCity || ipRegion,
      pincode: enriched.pincode || ipPostal,
      displayName: enriched.displayName || [ipCity, ipRegion].filter(Boolean).join(', '),
      liveLocation: enriched.liveLocation,
    });
  } catch (err) {
    console.error('IP location error:', err);
    res.status(503).json({
      success: false,
      message: 'Could not detect location automatically. Please search your area below.',
    });
  }
});

app.get('/api/location/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      return res.json({ success: true, results: [] });
    }

    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      q
    )}&countrycodes=in&addressdetails=1&limit=5`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'BaskeaLuxuryGifting/1.0 (concierge@baskea.in)',
        'Accept-Language': 'en',
      },
    });

    if (!response.ok) {
      return res.json({ success: true, results: [] });
    }

    const items = await response.json();
    const results = (Array.isArray(items) ? items : [])
      .map((item) => {
        const lat = Number(Number(item.lat).toFixed(6));
        const lon = Number(Number(item.lon).toFixed(6));
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return parseNominatimPlace(item, lat, lon);
      })
      .filter(Boolean);

    res.json({ success: true, results });
  } catch (err) {
    console.error('Location search error:', err);
    res.json({ success: true, results: [] });
  }
});

app.post('/api/orders', orderCreateLimiter, customerAuthRoutes.requireCustomerAuth, async (req, res) => {
  try {
    const orderId = req.body.orderId || `BSK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const rawPaymentStatus = req.body.paymentStatus || 'PENDING';
    const normalizedPaymentStatus =
      rawPaymentStatus === 'COD_PENDING' ? 'PENDING' : rawPaymentStatus;

    const rawLoc = req.body.customer?.liveLocation || req.body.liveLocation;
    const validLoc =
      rawLoc && Number.isFinite(Number(rawLoc.lat)) && Number.isFinite(Number(rawLoc.lng))
        ? {
            lat: Number(rawLoc.lat),
            lng: Number(rawLoc.lng),
            mapUrl:
              rawLoc.mapUrl ||
              `https://www.google.com/maps?q=${Number(rawLoc.lat)},${Number(rawLoc.lng)}`,
          }
        : { lat: null, lng: null, mapUrl: '' };

    const customerObj = {
      name: req.body.customer?.name || req.body.customerName,
      email: req.body.customer?.email || req.body.email,
      phone: req.body.customer?.phone || req.body.phone,
      address: req.body.customer?.address || req.body.address,
      landmark: req.body.customer?.landmark || req.body.landmark || '',
      city: req.body.customer?.city || req.body.city,
      pincode: req.body.customer?.pincode || req.body.pincode,
      liveLocation: validLoc,
    };

    const { createdAt: _ignoredCreatedAt, updatedAt: _ignoredUpdatedAt, ...safeBody } =
      req.body || {};

    const newOrder = await Order.create({
      ...safeBody,
      orderId,
      orderNumber: req.body.orderNumber || orderId,
      customer: customerObj,
      customerName: customerObj.name,
      email: customerObj.email,
      phone: customerObj.phone,
      address: customerObj.address,
      landmark: customerObj.landmark,
      city: customerObj.city,
      pincode: customerObj.pincode,
      liveLocation: validLoc,
      paymentStatus: normalizedPaymentStatus,
      fulfillmentStatus: req.body.fulfillmentStatus || req.body.orderStatus || 'Confirmed',
      orderStatus: req.body.orderStatus || req.body.fulfillmentStatus || 'Confirmed',
      createdAtMs: Date.now(),
    });

    res.status(201).json({ success: true, order: newOrder });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(400).json({ success: false, message: err.message });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ success: false, message: 'Unauthorized. Please sign in to view orders.' });
    }

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired session.' });
    }

    let query = null;
    if (payload.role === 'owner') {
      const owner = await Owner.findById(payload.sub).lean();
      if (!owner) {
        return res.status(401).json({ success: false, message: 'Owner session expired.' });
      }
      query = {};
    } else if (payload.role === 'customer') {
      const customer = await Customer.findById(payload.sub).lean();
      if (!customer) {
        return res.status(401).json({ success: false, message: 'Customer session expired.' });
      }
      const escapedEmail = String(customer.email || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const emailRegex = new RegExp(`^${escapedEmail}$`, 'i');
      query = { $or: [{ 'customer.email': emailRegex }, { email: emailRegex }] };
    } else {
      return res.status(401).json({ success: false, message: 'Unauthorized session.' });
    }

    const orders = await Order.find(query).sort({ createdAtMs: -1, _id: -1 }).lean();
    const formatted = orders.map((o) => {
      const parsedMs = o.createdAtMs
        ? Number(o.createdAtMs)
        : o.createdAt
          ? new Date(o.createdAt).getTime()
          : Date.now();
      return {
        ...o,
        createdAtMs: Number.isFinite(parsedMs) ? parsedMs : Date.now(),
        orderId: o.orderId || o.orderNumber,
        customerName: o.customerName || o.customer?.name || '',
        email: o.email || o.customer?.email || '',
        phone: o.phone || o.customer?.phone || '',
        address: o.address || o.customer?.address || '',
        landmark: o.landmark || o.customer?.landmark || '',
        city: o.city || o.customer?.city || '',
        pincode: o.pincode || o.customer?.pincode || '',
        liveLocation:
          o.customer?.liveLocation?.lat != null
            ? o.customer.liveLocation
            : o.liveLocation?.lat != null
              ? o.liveLocation
              : null,
        paymentStatus: o.paymentStatus === 'PENDING' ? 'COD_PENDING' : o.paymentStatus,
        fulfillmentStatus: o.fulfillmentStatus || o.orderStatus || 'Confirmed',
      };
    });
    res.json({ success: true, orders: formatted });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.patch('/api/orders/:id/status', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const nextStatus = req.body.fulfillmentStatus || req.body.orderStatus;
    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      {
        fulfillmentStatus: nextStatus,
        orderStatus: nextStatus,
      },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.json({ success: true, order: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete('/api/orders', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const deleteAll = Boolean(req.body?.deleteAll);
    const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];

    if (deleteAll) {
      const result = await Order.deleteMany({});
      return res.json({
        success: true,
        deletedCount: result.deletedCount || 0,
        message: `Deleted all ${result.deletedCount || 0} order(s) from database`,
      });
    }

    if (rawIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide order IDs to delete or set deleteAll to true.',
      });
    }

    const objectIds = rawIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    const orderNumbers = rawIds.map((id) => String(id));
    const result = await Order.deleteMany({
      $or: [
        ...(objectIds.length > 0 ? [{ _id: { $in: objectIds } }] : []),
        { orderNumber: { $in: orderNumbers } },
      ],
    });

    res.json({
      success: true,
      deletedCount: result.deletedCount || 0,
      message: `Deleted ${result.deletedCount || 0} selected order(s) from database`,
    });
  } catch (err) {
    console.error('Bulk delete orders error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Failed to delete orders',
    });
  }
});

app.delete('/api/orders/:id', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const idParam = req.params.id;
    let deleted = null;
    if (mongoose.Types.ObjectId.isValid(idParam)) {
      deleted = await Order.findByIdAndDelete(idParam);
    }
    if (!deleted) {
      deleted = await Order.findOneAndDelete({ orderNumber: idParam });
    }
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.json({
      success: true,
      deletedId: deleted._id.toString(),
      message: 'Order deleted permanently from database',
    });
  } catch (err) {
    console.error('Delete order error:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to delete order' });
  }
});

app.post('/api/corporate-inquiries', catalogueLimiter, async (req, res) => {
  try {
    const personName = String(req.body.personName || '').trim();
    const corporateName = String(req.body.corporateName || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '').slice(0, 10);
    const email = String(req.body.email || '').trim().toLowerCase();
    const address = String(req.body.address || '').trim();
    const quantity = String(req.body.quantity || '').trim();
    const requirement = String(req.body.requirement || '').trim();

    if (!personName) {
      return res.status(400).json({ success: false, message: 'Please enter the enquiring person name.' });
    }
    if (!corporateName) {
      return res.status(400).json({ success: false, message: 'Please enter your corporate / company name.' });
    }
    if (phone.length !== 10) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit contact number.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid business email address.' });
    }
    if (!address) {
      return res.status(400).json({ success: false, message: 'Please enter your office or delivery address.' });
    }
    if (!quantity) {
      return res.status(400).json({ success: false, message: 'Please specify the estimated quantity.' });
    }
    if (!requirement) {
      return res.status(400).json({ success: false, message: 'Please describe your gifting requirement.' });
    }

    const inquiryId = `CORP-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const inquiry = await CorporateInquiry.create({
      inquiryId,
      personName,
      corporateName,
      phone,
      email,
      address,
      quantity,
      requirement,
      status: 'New',
      createdAtMs: Date.now(),
    });

    // Notify owner asynchronously (do not fail inquiry submission if email is slow)
    Owner.findOne({}, { email: 1 })
      .lean()
      .then((owner) => {
        const notifyTo = owner?.email || (process.env.SMTP_USER || '').trim();
        if (notifyTo) {
          return sendCorporateInquiryEmail({ to: notifyTo, inquiry });
        }
      })
      .catch((mailErr) => console.error('Corporate inquiry alert email error:', mailErr.message));

    res.status(201).json({
      success: true,
      message: 'Corporate catalogue request submitted successfully.',
      inquiry,
    });
  } catch (err) {
    console.error('Create corporate inquiry error:', err);
    res.status(500).json({
      success: false,
      message: err.message || 'Could not submit inquiry right now.',
    });
  }
});

app.get('/api/corporate-inquiries', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const list = await CorporateInquiry.find().sort({ createdAtMs: -1, _id: -1 }).lean();
    res.json({ success: true, inquiries: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.patch('/api/corporate-inquiries/:id/status', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const nextStatus = String(req.body.status || '').trim();
    const allowed = ['New', 'Contacted', 'Quoted', 'Confirmed', 'Closed'];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }
    const updated = await CorporateInquiry.findByIdAndUpdate(
      req.params.id,
      { status: nextStatus },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Inquiry not found.' });
    }
    res.json({ success: true, inquiry: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

app.delete('/api/corporate-inquiries/:id', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const deleted = await CorporateInquiry.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Inquiry not found.' });
    }
    res.json({ success: true, deletedId: deleted._id.toString() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

function formatProductDoc(p) {
  return {
    _id: p._id.toString(),
    id: p.slugId || p._id.toString(),
    slugId: p.slugId || p._id.toString(),
    name: p.name,
    tagline: p.tagline || '',
    description: p.description || '',
    price: Number(p.price || 0),
    originalPrice: Number(p.originalPrice || p.price || 0),
    category: p.category,
    badge: p.badge || 'Handcrafted',
    weight: p.weight || '',
    isBoxOnly: Boolean(p.isBoxOnly),
    inStock: p.inStock !== false,
    images: Array.isArray(p.images) ? p.images.filter(Boolean).slice(0, 4) : [],
    accentGradient: p.accentGradient || 'from-[#1B3B2B] via-[#274E3A] to-[#3A6850]',
    iconAccent: p.iconAccent || '#C5A059',
    contents: Array.isArray(p.contents) ? p.contents.filter(Boolean) : [],
    specs: Array.isArray(p.specs)
      ? p.specs.filter((s) => s && (s.label || s.value))
      : [],
    sortOrder: Number(p.sortOrder || 0),
  };
}

function sanitizeProductPayload(body, isCreate = false) {
  const isBoxOnly =
    Boolean(body.isBoxOnly) || String(body.category || '').trim() === 'Trunks & Baskets';
  const price = Number(body.price);
  const originalPrice =
    body.originalPrice !== undefined && body.originalPrice !== ''
      ? Number(body.originalPrice)
      : price;

  const images = Array.isArray(body.images)
    ? body.images
        .map((img) => String(img || '').trim())
        .filter((img) => img.startsWith('data:image/') || /^https?:\/\//i.test(img) || img.startsWith('/'))
        .slice(0, 4)
    : [];

  const contents = isBoxOnly
    ? []
    : Array.isArray(body.contents)
      ? body.contents.map((c) => String(c || '').trim()).filter(Boolean)
      : [];

  const specs = isBoxOnly
    ? Array.isArray(body.specs)
      ? body.specs
          .map((s) => ({
            label: String(s?.label || '').trim(),
            value: String(s?.value || '').trim(),
          }))
          .filter((s) => s.label && s.value)
      : []
    : [];

  const data = {
    name: String(body.name || '').trim(),
    tagline: String(body.tagline || '').trim(),
    description: String(body.description || '').trim(),
    price,
    originalPrice: Number.isFinite(originalPrice) && originalPrice >= price ? originalPrice : price,
    category: isBoxOnly ? 'Trunks & Baskets' : String(body.category || '').trim(),
    badge: String(body.badge || '').trim() || (isBoxOnly ? 'Artisanal Box' : 'Handcrafted'),
    weight: String(body.weight || '').trim(),
    isBoxOnly,
    inStock: body.inStock !== false,
    images,
    accentGradient:
      String(body.accentGradient || '').trim() ||
      'from-[#1B3B2B] via-[#274E3A] to-[#3A6850]',
    iconAccent: String(body.iconAccent || '').trim() || '#C5A059',
    contents,
    specs,
    sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
  };

  if (isCreate) {
    const rawSlug = String(body.slugId || body.id || '').trim();
    data.slugId = rawSlug || `bsk-prod-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
  }

  return data;
}

app.get('/api/products', async (req, res) => {
  try {
    const docs = await Product.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
    res.json({ success: true, products: docs.map(formatProductDoc) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/products/seed', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const incoming = Array.isArray(req.body?.products) ? req.body.products : [];
    if (incoming.length === 0) {
      return res.status(400).json({ success: false, message: 'No products provided to import.' });
    }

    let inserted = 0;
    for (let i = 0; i < incoming.length; i += 1) {
      const item = incoming[i];
      const slugId = String(item.id || item.slugId || '').trim();
      if (!slugId) continue;
      const exists = await Product.findOne({ slugId }).lean();
      if (exists) continue;
      const payload = sanitizeProductPayload({ ...item, slugId, sortOrder: i }, true);
      if (!payload.name || !Number.isFinite(payload.price)) continue;
      await Product.create(payload);
      inserted += 1;
    }

    const allDocs = await Product.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
    res.json({
      success: true,
      inserted,
      products: allDocs.map(formatProductDoc),
      message: `Loaded ${inserted} catalog product(s) into Product Manager.`,
    });
  } catch (err) {
    console.error('Seed products error:', err);
    res.status(500).json({ success: false, message: err.message || 'Could not seed products.' });
  }
});

app.post('/api/products', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const payload = sanitizeProductPayload(req.body || {}, true);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Product name is required.' });
    }
    if (!payload.category) {
      return res.status(400).json({ success: false, message: 'Product category is required.' });
    }
    if (!Number.isFinite(payload.price) || payload.price < 0) {
      return res.status(400).json({ success: false, message: 'Please enter a valid price.' });
    }

    const created = await Product.create(payload);
    res.status(201).json({
      success: true,
      product: formatProductDoc(created.toObject()),
      message: `"${created.name}" added to your store catalog.`,
    });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(400).json({ success: false, message: err.message || 'Could not create product.' });
  }
});

app.patch('/api/products/:id', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const idParam = req.params.id;
    const filter = mongoose.Types.ObjectId.isValid(idParam)
      ? { $or: [{ _id: idParam }, { slugId: idParam }] }
      : { slugId: idParam };

    const existing = await Product.findOne(filter);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const merged = {
      ...existing.toObject(),
      ...req.body,
    };
    const payload = sanitizeProductPayload(merged, false);
    if (!payload.name) {
      return res.status(400).json({ success: false, message: 'Product name is required.' });
    }
    if (!Number.isFinite(payload.price) || payload.price < 0) {
      return res.status(400).json({ success: false, message: 'Please enter a valid price.' });
    }

    Object.assign(existing, payload);
    await existing.save();

    res.json({
      success: true,
      product: formatProductDoc(existing.toObject()),
      message: `"${existing.name}" updated live.`,
    });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(400).json({ success: false, message: err.message || 'Could not update product.' });
  }
});

app.delete('/api/products/:id', ownerAuthRoutes.requireOwnerAuth, async (req, res) => {
  try {
    const idParam = req.params.id;
    let deleted = null;
    if (mongoose.Types.ObjectId.isValid(idParam)) {
      deleted = await Product.findByIdAndDelete(idParam);
    }
    if (!deleted) {
      deleted = await Product.findOneAndDelete({ slugId: idParam });
    }
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    res.json({
      success: true,
      deletedId: deleted._id.toString(),
      slugId: deleted.slugId,
      message: `"${deleted.name}" removed from catalog.`,
    });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ success: false, message: err.message || 'Could not delete product.' });
  }
});

// Global Express error guard (prevents stack trace leaks & malformed-body crashes)
app.use((err, req, res, next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large. Please upload smaller images.',
    });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }
  console.error('Unhandled API error:', err?.message || err);
  if (res.headersSent) return next(err);
  return res.status(500).json({
    success: false,
    message: 'Something went wrong on the server. Please try again.',
  });
});

mongoose.connection.on('error', (err) => {
  console.error('MongoDB runtime error:', err?.message || err);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => console.log(`Baskea API running on http://localhost:${PORT}`));
server.requestTimeout = 30000;
server.headersTimeout = 35000;
