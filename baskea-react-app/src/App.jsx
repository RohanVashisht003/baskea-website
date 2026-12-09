import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CheckCircle2, Gift, Plus } from 'lucide-react';
import {
  HAMPERS_CATALOG,
  EMPTY_BOXES_CATALOG,
  CATEGORIES,
  CUSTOM_BOX_BASES,
  CUSTOM_ADDON_ITEMS,
  DEFAULT_GIFT_MESSAGES,
  HERO_SLIDES
} from './data/catalogData';
import { formatINR } from './utils/formatters';

import OpeningCurtain from './components/OpeningCurtain';
import Header from './components/Header';
import HeroSlideshow from './components/HeroSlideshow';
import CustomHamperBuilder from './components/CustomHamperBuilder';
import ProductDetailPage from './components/ProductDetailPage';
import AdminDatabaseDashboard from './components/AdminDatabaseDashboard';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import RazorpayModal from './components/RazorpayModal';
import {
  CustomerAuthModal,
  CustomerProfileModal,
  MyOrdersModal
} from './components/CustomerAccountModals';
import {
  OwnerLoginModal,
  OwnerSecurityModal,
  OrderConfirmationModal
} from './components/OwnerAndReceiptModals';
import AiConciergeChat from './components/AiConciergeChat';
import PolicyModals from './components/PolicyModals';
import CorporateInquiryModal from './components/CorporateInquiryModal';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const CUSTOMER_TOKEN_STORAGE_KEY = 'baskea_customer_token_v1';
const OWNER_TOKEN_STORAGE_KEY = 'baskea_owner_token_v1';

export default function App() {
  const [orders, setOrders] = useState([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [dbProducts, setDbProducts] = useState([]);

  const [customerProfile, setCustomerProfile] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [pendingCheckoutAfterLogin, setPendingCheckoutAfterLogin] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [myOrdersModalOpen, setMyOrdersModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileEditForm, setProfileEditForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    landmark: '',
    city: '',
    pincode: '',
    liveLocation: null
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [activeView, setActiveView] = useState('storefront');
  const [isOwnerAuthenticated, setIsOwnerAuthenticated] = useState(false);
  const [ownerProfile, setOwnerProfile] = useState(null);
  const [ownerLoginModalOpen, setOwnerLoginModalOpen] = useState(false);
  const [ownerSecurityModalOpen, setOwnerSecurityModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All Hampers');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductPage, setSelectedProductPage] = useState(null);
  const [pdpQuantity, setPdpQuantity] = useState(1);
  const [pdpSelectedAddons, setPdpSelectedAddons] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [policyModal, setPolicyModal] = useState(null);
  const [corporateModalOpen, setCorporateModalOpen] = useState(false);
  const [corporateInquiries, setCorporateInquiries] = useState([]);
  const [toastNotification, setToastNotification] = useState(null);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'model',
      text: 'Namaste! Welcome to Báskea. Looking for a luxury hamper for a wedding, birthday, festive celebration, or corporate gift? Tell me your occasion and budget, and I will curate the perfect box for you.',
      recommendedIds: []
    }
  ]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (isChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen, isChatLoading]);

  const handleSendChatMessage = async (customText) => {
    const query = (customText ?? chatInput).trim();
    if (!query || isChatLoading) return;

    const updatedHistory = [...chatMessages, { role: 'user', text: query, recommendedIds: [] }];
    setChatMessages(updatedHistory);
    if (!customText) setChatInput('');
    setIsChatLoading(true);

    const catalogSummary = HAMPERS_CATALOG.map(
      (h) =>
        `ID: ${h.id} | Name: ${h.name} | Price: ₹${h.price} | Category: ${h.category} | Contents: ${h.contents.join(', ')}`
    ).join('\n');

    const systemPrompt = `You are the warm, refined AI Gifting Concierge for Báskea (an artisanal luxury hamper brand based in New Delhi, India).
Store details:
- Free insured Pan-India shipping on orders above ₹2,499 (₹149 below that).
- Every hamper includes a complimentary wax-sealed handwritten or default gift card.
- Customers can also build a custom box in the "Make Your Own Hamper" tab or buy standalone luxury gift boxes, trunks, and baskets in the "Trunks & Baskets" section.
- Customer care phone: +91 8744882317 | Email: concierge@baskea.in.
- Payment methods: Razorpay (UPI, Cards, NetBanking) and Cash on Delivery.

Available Hampers Catalog:
${catalogSummary}

Guidelines:
- Keep responses concise (2–4 sentences), helpful, and warm.
- Recommend specific hampers from the catalog with their exact INR prices when relevant.
- Whenever you recommend specific hamper(s) from the catalog above, end your reply with a single line formatted exactly like: RECOMMENDED_IDS: bsk-01, bsk-03 (using only valid IDs from the catalog, or omit if none apply).`;

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const contents = updatedHistory.map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }]
    }));

    const payload = {
      contents,
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      }
    };

    try {
      let response = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) break;
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
      }

      if (!response || !response.ok) {
        throw new Error('Concierge temporarily unavailable');
      }

      const data = await response.json();
      const rawReply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        'I would love to help you pick a hamper! Explore our Royal Saffron & Pistachio Trunk (₹3,499) or reach our studio at +91 8744882317.';

      let cleanText = rawReply;
      let recommendedIds = [];
      const recMatch = rawReply.match(/RECOMMENDED_IDS:\s*([a-z0-9,\s-]+)/i);
      if (recMatch) {
        recommendedIds = recMatch[1]
          .split(',')
          .map((id) => id.trim())
          .filter((id) => HAMPERS_CATALOG.some((h) => h.id === id));
        cleanText = rawReply.replace(/RECOMMENDED_IDS:.*$/im, '').trim();
      }

      setChatMessages((prev) => [
        ...prev,
        { role: 'model', text: cleanText, recommendedIds }
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: 'Our AI Concierge is catching its breath! You can browse our bestselling Royal Saffron & Pistachio Trunk (₹3,499) below or call our New Delhi studio at +91 8744882317.',
          recommendedIds: ['bsk-01']
        }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);
  const hoverCooldownRef = useRef(0);

  const [curtainOpen, setCurtainOpen] = useState(false);
  const [curtainPulling, setCurtainPulling] = useState(false);

  const handleCurtainReveal = () => {
    if (curtainPulling || curtainOpen) return;
    setCurtainPulling(true);
    setTimeout(() => {
      setCurtainOpen(true);
    }, 350);
  };

  const triggerHoverSlide = (nextIdx) => {
    const now = Date.now();
    if (now - hoverCooldownRef.current < 320) return;
    hoverCooldownRef.current = now;
    setCurrentSlide(nextIdx);
  };

  const [selectedCustomBox, setSelectedCustomBox] = useState(CUSTOM_BOX_BASES[0]);
  const [selectedCustomAddons, setSelectedCustomAddons] = useState([
    CUSTOM_ADDON_ITEMS[0].id,
    CUSTOM_ADDON_ITEMS[1].id,
    CUSTOM_ADDON_ITEMS[2].id
  ]);
  const [customHamperTitle, setCustomHamperTitle] = useState('My Bespoke Báskea Trunk');

  const [cart, setCart] = useState([]);
  const [giftMessageMode, setGiftMessageMode] = useState('default');
  const [selectedDefaultMessage, setSelectedDefaultMessage] = useState(DEFAULT_GIFT_MESSAGES[0]);
  const [giftMessage, setGiftMessage] = useState(DEFAULT_GIFT_MESSAGES[0]);
  const [customerForm, setCustomerForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    landmark: '',
    city: '',
    pincode: '',
    liveLocation: null,
    paymentMethod: 'RAZORPAY'
  });
  const [formError, setFormError] = useState('');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const [razorpayModalOpen, setRazorpayModalOpen] = useState(false);
  const [razorpayTab, setRazorpayTab] = useState('upi');
  const [upiId, setUpiId] = useState('customer@okicici');
  const [cardDetails, setCardDetails] = useState({
    number: '4111 •••• •••• 1111',
    expiry: '09/29',
    cvv: '842',
    name: ''
  });
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [completedOrder, setCompletedOrder] = useState(null);

  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState('ALL');

  useEffect(() => {
    if (isSlidePaused || activeView !== 'storefront') return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isSlidePaused, activeView]);

  const fetchOrders = async (tokenOverride) => {
    const ownerToken = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    const customerToken = sessionStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY);
    const authToken = tokenOverride || ownerToken || customerToken;
    if (!authToken) {
      setOrders([]);
      return;
    }
    try {
      setDbLoading(true);
      const res = await fetch(`${API_URL}/api/orders`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!res.ok) {
        if (res.status === 401) setOrders([]);
        throw new Error('Failed to fetch orders');
      }
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.orders || [];
      list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      setOrders(list);
    } catch (error) {
      console.error('Error loading orders from API:', error);
    } finally {
      setDbLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/api/products`);
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.products)) {
        setDbProducts(data.products);
      }
    } catch (err) {
      console.error('Error loading products from API:', err);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (isOwnerAuthenticated || customerProfile) {
      fetchOrders();
    } else {
      setOrders([]);
    }
  }, [isOwnerAuthenticated, customerProfile]);

  const fetchCorporateInquiries = async (tokenOverride) => {
    const token = tokenOverride || sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/corporate-inquiries`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.inquiries)) {
        setCorporateInquiries(data.inquiries);
      }
    } catch (err) {
      console.error('Error loading corporate inquiries:', err);
    }
  };

  useEffect(() => {
    localStorage.removeItem(OWNER_TOKEN_STORAGE_KEY);
    const savedToken = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!savedToken) return;

    fetch(`${API_URL}/api/owner/me`, {
      headers: { Authorization: `Bearer ${savedToken}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.owner) {
          setIsOwnerAuthenticated(true);
          setOwnerProfile(data.owner);
          fetchCorporateInquiries(savedToken);
        } else {
          sessionStorage.removeItem(OWNER_TOKEN_STORAGE_KEY);
        }
      })
      .catch(() => {});
  }, []);

  const syncCustomerCheckoutForm = (profile) => {
    if (!profile) return;
    setCustomerForm((prev) => ({
      ...prev,
      fullName: profile.fullName || '',
      email: profile.email || '',
      phone: profile.phone || '',
      address: profile.address || '',
      landmark: profile.landmark || '',
      city: profile.city || '',
      pincode: profile.pincode || '',
      liveLocation: profile.liveLocation || null
    }));
  };

  useEffect(() => {
    localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
    const savedCustomerToken = sessionStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY);
    if (!savedCustomerToken) return;

    fetch(`${API_URL}/api/customer/me`, {
      headers: { Authorization: `Bearer ${savedCustomerToken}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data.customer) {
          setCustomerProfile(data.customer);
          syncCustomerCheckoutForm(data.customer);
        } else {
          sessionStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
        }
      })
      .catch(() => {});
  }, []);

  const showToast = (message) => {
    setToastNotification(message);
    setTimeout(() => {
      setToastNotification(null);
    }, 3400);
  };

  const handleCustomerAuthSuccess = ({ token, customer, isNew }) => {
    localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
    if (token) {
      sessionStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, token);
    }
    if (customer) {
      setCustomerProfile(customer);
      syncCustomerCheckoutForm(customer);
    }
    setAuthModalOpen(false);

    if (pendingCheckoutAfterLogin && cart.length > 0) {
      setPendingCheckoutAfterLogin(false);
      setIsCheckoutOpen(true);
      showToast(
        isNew
          ? `Welcome, ${customer?.fullName || customer?.loginId}! Continuing to checkout...`
          : `Signed in as ${customer?.fullName || customer?.loginId} — continuing to checkout!`
      );
      return;
    }

    setPendingCheckoutAfterLogin(false);
    showToast(
      isNew
        ? `Welcome to Báskea, ${customer?.fullName || customer?.loginId || 'Member'}!`
        : `Welcome back, ${customer?.fullName || customer?.loginId || 'Member'}!`
    );
  };

  const handleCustomerLogout = () => {
    localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
    setCustomerProfile(null);
    setPendingCheckoutAfterLogin(false);
    setIsCheckoutOpen(false);
    setAccountDropdownOpen(false);
    setProfileModalOpen(false);
    setCustomerForm((prev) => ({
      ...prev,
      fullName: '',
      email: '',
      phone: '',
      address: '',
      landmark: '',
      city: '',
      pincode: '',
      liveLocation: null
    }));
    showToast('Signed out of your Báskea account');
  };

  const openCustomerProfileModal = () => {
    if (!customerProfile) return;
    setProfileEditForm({
      fullName: customerProfile.fullName || '',
      phone: customerProfile.phone || '',
      address: customerProfile.address || '',
      landmark: customerProfile.landmark || '',
      city: customerProfile.city || '',
      pincode: customerProfile.pincode || '',
      liveLocation: customerProfile.liveLocation || null
    });
    setAccountDropdownOpen(false);
    setProfileModalOpen(true);
  };

  const handleSaveCustomerProfile = async (e) => {
    e.preventDefault();
    if (!customerProfile) return;
    if (!profileEditForm.fullName.trim()) {
      showToast('Full name cannot be empty.');
      return;
    }
    const cleanPhone = profileEditForm.phone.replace(/\D/g, '');
    if (cleanPhone && cleanPhone.length !== 10) {
      showToast('Mobile number must be 10 digits (or leave blank).');
      return;
    }

    const token = sessionStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY);
    if (!token) {
      showToast('Session expired. Please sign in again.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await fetch(`${API_URL}/api/customer/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          fullName: profileEditForm.fullName.trim(),
          phone: cleanPhone,
          address: profileEditForm.address.trim(),
          landmark: (profileEditForm.landmark || '').trim(),
          city: profileEditForm.city.trim(),
          pincode: profileEditForm.pincode.replace(/\D/g, ''),
          liveLocation: profileEditForm.liveLocation || null
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not save profile changes.');
        return;
      }

      setCustomerProfile(data.customer);
      syncCustomerCheckoutForm(data.customer);
      setProfileModalOpen(false);
      showToast('Customer profile updated!');
    } catch (err) {
      console.error('Error updating profile:', err);
      showToast('Could not save profile changes.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleOwnerAuthSuccess = ({ token, owner }) => {
    localStorage.removeItem(OWNER_TOKEN_STORAGE_KEY);
    if (token) {
      sessionStorage.setItem(OWNER_TOKEN_STORAGE_KEY, token);
      fetchCorporateInquiries(token);
    }
    setOwnerProfile(owner || null);
    setIsOwnerAuthenticated(true);
    setOwnerLoginModalOpen(false);
    setActiveView('admin');
    showToast(
      owner?.loginId
        ? `Signed in as ${owner.loginId} — Welcome to Báskea Owner Portal`
        : 'Authenticated into Báskea Owner Workspace'
    );
  };

  const handleOwnerLogout = () => {
    localStorage.removeItem(OWNER_TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(OWNER_TOKEN_STORAGE_KEY);
    setOwnerProfile(null);
    setCorporateInquiries([]);
    setIsOwnerAuthenticated(false);
    setActiveView('storefront');
    showToast('Exited Owner Portal — Returned to Client Storefront');
  };

  const handleCorporateStatusChange = async (id, nextStatus) => {
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/corporate-inquiries/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not update inquiry status.');
        return;
      }
      setCorporateInquiries((prev) =>
        prev.map((item) => (item._id === id ? { ...item, status: nextStatus } : item))
      );
      showToast(`Updated corporate inquiry status to "${nextStatus}"`);
    } catch {
      showToast('Could not update inquiry status.');
    }
  };

  const handleDeleteCorporateInquiry = async (id, label) => {
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/corporate-inquiries/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not delete corporate inquiry.');
        return;
      }
      setCorporateInquiries((prev) => prev.filter((item) => item._id !== id));
      showToast(`Deleted corporate inquiry ${label || ''}`);
    } catch {
      showToast('Could not delete corporate inquiry.');
    }
  };

  const hasDbProducts = dbProducts.length > 0;
  const liveHampersCatalog = useMemo(
    () => (hasDbProducts ? dbProducts.filter((p) => !p.isBoxOnly) : HAMPERS_CATALOG),
    [hasDbProducts, dbProducts]
  );
  const liveBoxesCatalog = useMemo(
    () => (hasDbProducts ? dbProducts.filter((p) => p.isBoxOnly) : EMPTY_BOXES_CATALOG),
    [hasDbProducts, dbProducts]
  );
  const allManageableProducts = useMemo(
    () => (hasDbProducts ? dbProducts : [...HAMPERS_CATALOG, ...EMPTY_BOXES_CATALOG]),
    [hasDbProducts, dbProducts]
  );

  const handleSeedDefaultProducts = async () => {
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) {
      showToast('Owner session expired. Please sign in again.');
      return false;
    }
    try {
      const res = await fetch(`${API_URL}/api/products/seed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          products: [...HAMPERS_CATALOG, ...EMPTY_BOXES_CATALOG]
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not load default catalog.');
        return false;
      }
      setDbProducts(data.products || []);
      showToast(data.message || 'Default products loaded into Product Manager!');
      return true;
    } catch {
      showToast('Could not load default catalog.');
      return false;
    }
  };

  const handleSaveProduct = async (productPayload) => {
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) {
      showToast('Owner session expired. Please sign in again.');
      return false;
    }

    try {
      // If editing/adding before seeding MongoDB, seed existing defaults first so none disappear!
      let workingProducts = dbProducts;
      if (workingProducts.length === 0) {
        const seedRes = await fetch(`${API_URL}/api/products/seed`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            products: [...HAMPERS_CATALOG, ...EMPTY_BOXES_CATALOG]
          })
        });
        const seedData = await seedRes.json();
        if (seedRes.ok && seedData?.success && Array.isArray(seedData.products)) {
          workingProducts = seedData.products;
          setDbProducts(workingProducts);
        }
      }

      const targetId = productPayload._id || productPayload.slugId;
      const existingMatch = targetId
        ? workingProducts.find((p) => p._id === targetId || p.slugId === targetId || p.id === targetId)
        : null;

      const isUpdate = Boolean(existingMatch);
      const endpoint = isUpdate
        ? `${API_URL}/api/products/${existingMatch._id || existingMatch.slugId}`
        : `${API_URL}/api/products`;

      const res = await fetch(endpoint, {
        method: isUpdate ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(productPayload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not save product.');
        return false;
      }

      await fetchProducts();
      showToast(data.message || 'Product saved live!');
      return true;
    } catch {
      showToast('Could not save product. Please try again.');
      return false;
    }
  };

  const handleDeleteProduct = async (id, name) => {
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) {
      showToast('Owner session expired. Please sign in again.');
      return false;
    }
    try {
      const res = await fetch(`${API_URL}/api/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not delete product.');
        return false;
      }
      setDbProducts((prev) => prev.filter((p) => p._id !== id && p.id !== id));
      showToast(`Deleted "${name || 'product'}" from storefront`);
      return true;
    } catch {
      showToast('Could not delete product.');
      return false;
    }
  };

  const handleToggleProductStock = async (product) => {
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/products/${product._id || product.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ inStock: product.inStock === false })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not update stock status.');
        return;
      }
      setDbProducts((prev) =>
        prev.map((p) => (p._id === data.product._id ? data.product : p))
      );
      showToast(
        `${data.product.name}: marked ${data.product.inStock ? 'In Stock' : 'Out of Stock'}`
      );
    } catch {
      showToast('Could not update stock status.');
    }
  };

  const customerOrders = useMemo(() => {
    if (!customerProfile) return [];
    return orders.filter(
      (o) =>
        (o.email || '').toLowerCase() === customerProfile.email.toLowerCase() ||
        (o.phone && o.phone === customerProfile.phone)
    );
  }, [orders, customerProfile]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );

  const freeShippingThreshold = 2499;
  const shippingFee = cartSubtotal >= freeShippingThreshold || cartSubtotal === 0 ? 0 : 149;
  const orderTotal = cartSubtotal + shippingFee;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - cartSubtotal);

  const openProductDetailPage = (product) => {
    setSelectedProductPage(product);
    setPdpQuantity(1);
    setPdpSelectedAddons([]);
    setActiveView('storefront');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const togglePdpAddon = (addonId) => {
    setPdpSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const addToCart = (product, quantity = 1) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex((i) => i.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity
        };
        return updated;
      }
      return [...prev, { product, quantity }];
    });
    showToast(`Added "${product.name}" to your gift bag`);
  };

  const updateCartQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleSelectCategoryTab = (category, shouldScroll = true) => {
    setSelectedProductPage(null);
    setActiveView('storefront');
    setSelectedCategory(category);
    if (shouldScroll) {
      setTimeout(() => {
        document
          .getElementById('curated-collection')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  const doesHamperMatchCategory = (hamper, category) => {
    if (category === 'All Hampers') return true;
    if (category === 'Festive')
      return hamper.category === 'Festive & Diwali' || hamper.category === 'Festive';
    if (category === 'Birthday')
      return (
        hamper.category === 'Birthday & Anniversary' || hamper.category === 'Birthday'
      );
    if (category === 'Corporate Gifting')
      return (
        hamper.category === 'Corporate Luxe' ||
        hamper.category === 'Corporate Gifting'
      );
    if (category === 'Wedding & Trousseau')
      return (
        hamper.category === 'Wedding & Trousseau' ||
        hamper.id === 'bsk-08' ||
        hamper.id === 'bsk-04'
      );
    return hamper.category === category;
  };

  const categoryCounts = useMemo(() => {
    const counts = {};
    CATEGORIES.forEach((cat) => {
      if (cat === 'Make Your Own Hamper') {
        counts[cat] = CUSTOM_ADDON_ITEMS.length;
      } else if (cat === 'Trunks & Baskets') {
        counts[cat] = liveBoxesCatalog.length;
      } else {
        counts[cat] = liveHampersCatalog.filter((h) =>
          doesHamperMatchCategory(h, cat)
        ).length;
      }
    });
    return counts;
  }, [liveHampersCatalog, liveBoxesCatalog]);

  const filteredHampers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearchFn = (item) =>
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.tagline.toLowerCase().includes(q) ||
      (item.contents || []).some((c) => c.toLowerCase().includes(q)) ||
      (item.specs || []).some((s) => s.value.toLowerCase().includes(q));

    if (selectedCategory === 'Trunks & Baskets') {
      return liveBoxesCatalog.filter(matchesSearchFn);
    }

    const baseList =
      q && selectedCategory === 'All Hampers'
        ? [...liveHampersCatalog, ...liveBoxesCatalog]
        : liveHampersCatalog;

    return baseList.filter((item) => {
      const matchesCategory =
        q && selectedCategory === 'All Hampers'
          ? true
          : doesHamperMatchCategory(item, selectedCategory);
      return matchesCategory && matchesSearchFn(item);
    });
  }, [selectedCategory, searchQuery, liveHampersCatalog, liveBoxesCatalog]);

  const customHamperTotal = useMemo(() => {
    const addonsSum = CUSTOM_ADDON_ITEMS.filter((a) =>
      selectedCustomAddons.includes(a.id)
    ).reduce((sum, item) => sum + item.price, 0);
    return selectedCustomBox.price + addonsSum;
  }, [selectedCustomBox, selectedCustomAddons]);

  const toggleCustomAddon = (addonId) => {
    setSelectedCustomAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleAddCustomHamperToCart = () => {
    if (selectedCustomAddons.length === 0) {
      showToast('Please select at least 1 artisanal item for your hamper');
      return;
    }
    const chosenItems = CUSTOM_ADDON_ITEMS.filter((a) =>
      selectedCustomAddons.includes(a.id)
    );
    const customProduct = {
      id: `custom-${Date.now()}`,
      name: customHamperTitle.trim() || 'My Bespoke Báskea Hamper',
      tagline: `Custom curated in ${selectedCustomBox.name}`,
      price: customHamperTotal,
      originalPrice: Math.round(customHamperTotal * 1.12),
      category: 'Make Your Own Hamper',
      badge: 'Custom Curated',
      weight: `${(0.6 + chosenItems.length * 0.25).toFixed(1)} kg`,
      accentGradient: 'from-[#1B3B2B] via-[#2C5540] to-[#46755C]',
      iconAccent: '#C5A059',
      contents: [selectedCustomBox.name, ...chosenItems.map((i) => i.name)]
    };
    addToCart(customProduct, 1);
    setIsCartOpen(true);
  };

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    setFormError('');

    const customerToken = sessionStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY);
    if (!customerProfile || !customerToken) {
      setIsCheckoutOpen(false);
      setPendingCheckoutAfterLogin(true);
      setAuthMode('login');
      setAuthModalOpen(true);
      showToast('Please sign in or create an account to place your order.');
      return;
    }

    if (cart.length === 0) {
      setFormError('Your gift bag is currently empty.');
      return;
    }
    if (!customerForm.fullName.trim()) {
      setFormError('Please enter recipient / customer full name.');
      return;
    }
    if (!customerForm.email.trim() || !customerForm.email.includes('@')) {
      setFormError('Please enter a valid email address for order confirmation.');
      return;
    }
    const cleanPhone = customerForm.phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!customerForm.address.trim() || !customerForm.city.trim()) {
      setFormError('Please provide the complete delivery address and city.');
      return;
    }
    const cleanPin = customerForm.pincode.replace(/\D/g, '');
    if (cleanPin.length !== 6) {
      setFormError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    if (customerForm.paymentMethod === 'RAZORPAY') {
      setCardDetails((prev) => ({ ...prev, name: customerForm.fullName.toUpperCase() }));
      setRazorpayModalOpen(true);
    } else {
      finalizeOrderInDatabase({
        paymentStatus: 'COD_PENDING',
        razorpayOrderId: 'COD_DIRECT',
        razorpayPaymentId: 'N/A',
        paymentChannel: 'Cash on Delivery'
      });
    }
  };

  const handleRazorpaySuccess = () => {
    setIsProcessingPayment(true);
    setTimeout(async () => {
      const randomRzpOrder =
        'order_' + Math.random().toString(36).substring(2, 11).toUpperCase();
      const randomRzpPayment =
        'pay_' + Math.random().toString(36).substring(2, 12).toUpperCase();

      const channelLabel =
        razorpayTab === 'upi'
          ? `Razorpay UPI (${upiId || 'QR'})`
          : razorpayTab === 'card'
          ? 'Razorpay Card (•••• 1111)'
          : `Razorpay NetBanking (${selectedBank})`;

      await finalizeOrderInDatabase({
        paymentStatus: 'PAID',
        razorpayOrderId: randomRzpOrder,
        razorpayPaymentId: randomRzpPayment,
        paymentChannel: channelLabel
      });

      setIsProcessingPayment(false);
      setRazorpayModalOpen(false);
    }, 1100);
  };

  const finalizeOrderInDatabase = async ({
    paymentStatus,
    razorpayOrderId,
    razorpayPaymentId,
    paymentChannel
  }) => {
    setIsSubmittingOrder(true);
    setFormError('');

    const orderNumber = `BSK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();

    const orderRecord = {
      orderId: orderNumber,
      razorpayOrderId,
      razorpayPaymentId,
      paymentMethod: customerForm.paymentMethod,
      paymentChannel,
      paymentStatus,
      fulfillmentStatus: 'Confirmed',
      customerName: customerForm.fullName.trim(),
      email: customerForm.email.trim(),
      phone: customerForm.phone.replace(/\D/g, ''),
      address: customerForm.address.trim(),
      landmark: (customerForm.landmark || '').trim(),
      city: customerForm.city.trim(),
      pincode: customerForm.pincode.replace(/\D/g, ''),
      liveLocation: customerForm.liveLocation || null,
      giftMessage: giftMessage.trim() || 'No gift card message',
      items: cart.map((item) => ({
        id: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        customNote: item.product.customNote || '',
        lineTotal: item.product.price * item.quantity
      })),
      itemSummary: cart.map((i) => `${i.quantity}x ${i.product.name}`).join(' | '),
      subtotal: cartSubtotal,
      shippingFee,
      totalAmount: orderTotal,
      createdAtMs: now.getTime()
    };

    try {
      const customerToken = sessionStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY);
      if (!customerToken) {
        setIsCheckoutOpen(false);
        setPendingCheckoutAfterLogin(true);
        setAuthMode('login');
        setAuthModalOpen(true);
        showToast('Please sign in to place your order.');
        return;
      }

      console.log('Submitting order to:', `${API_URL}/api/orders`, orderRecord);
      const res = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`
        },
        body: JSON.stringify(orderRecord)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || `Server returned ${res.status}`);
      }

      const savedData = await res.json();
      const createdOrder = savedData.order || savedData;

      setCompletedOrder({
        docId: createdOrder._id || createdOrder.id || orderNumber,
        ...orderRecord
      });
      setCart([]);
      setGiftMessage('');
      setIsCheckoutOpen(false);
      setIsCartOpen(false);
      await fetchOrders();
      showToast(`Order ${orderNumber} placed & saved to MongoDB!`);
    } catch (err) {
      console.error('Failed to save order to database:', err);
      setFormError(
        `Could not save order (${err.message}). Make sure your backend server is running on ${API_URL}.`
      );
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleStatusChange = async (docId, newStatus) => {
    if (!docId) return;
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) {
      showToast('Owner session expired. Please sign in again.');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/orders/${docId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ fulfillmentStatus: newStatus, orderStatus: newStatus })
      });
      if (!res.ok) throw new Error('Failed to update order status');
      await fetchOrders();
      showToast(`Updated order status to "${newStatus}"`);
    } catch (err) {
      console.error('Error updating status:', err);
      showToast('Could not update order status.');
    }
  };

  const handleDeleteOrder = async (docId, orderLabel) => {
    if (!docId) return false;
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) {
      showToast('Owner session expired. Please sign in again.');
      return false;
    }

    try {
      const res = await fetch(`${API_URL}/api/orders/${docId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not delete order.');
        return false;
      }

      setOrders((prev) =>
        prev.filter((o) => (o.docId || o._id || o.id || o.orderId) !== docId)
      );
      showToast(`Deleted order ${orderLabel || docId} from database`);
      return true;
    } catch (err) {
      console.error('Error deleting order:', err);
      showToast('Could not delete order. Please try again.');
      return false;
    }
  };

  const handleBulkDeleteOrders = async ({ ids = [], deleteAll = false, label = '' }) => {
    const token = sessionStorage.getItem(OWNER_TOKEN_STORAGE_KEY);
    if (!token) {
      showToast('Owner session expired. Please sign in again.');
      return false;
    }

    try {
      const res = await fetch(`${API_URL}/api/orders`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ ids, deleteAll })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Could not delete orders.');
        return false;
      }

      if (deleteAll) {
        setOrders([]);
      } else {
        const idSet = new Set(ids);
        setOrders((prev) =>
          prev.filter((o) => !idSet.has(o.docId || o._id || o.id || o.orderId))
        );
      }

      showToast(
        label
          ? `Deleted ${data.deletedCount ?? ids.length} order(s) (${label})`
          : data.message || 'Orders deleted from database'
      );
      return true;
    } catch (err) {
      console.error('Error bulk deleting orders:', err);
      showToast('Could not delete orders. Please try again.');
      return false;
    }
  };

  const exportDatabaseExcel = async () => {
    if (orders.length === 0 && corporateInquiries.length === 0) {
      showToast('No orders or catalogue requests in database yet to export.');
      return;
    }

    try {
      const XLSX = await import('xlsx');

      const formatIstDate = (msVal, fallbackStr) => {
        const dt = msVal ? new Date(Number(msVal)) : fallbackStr ? new Date(fallbackStr) : null;
        if (!dt || Number.isNaN(dt.getTime())) return String(fallbackStr || '');
        return dt.toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        });
      };

      const buildItemSummary = (order) => {
        if (Array.isArray(order.items) && order.items.length > 0) {
          return order.items
            .map((it) => {
              const base = `${it.name || 'Item'} × ${it.quantity || 1}`;
              return it.customNote ? `${base} (${it.customNote})` : base;
            })
            .join(' | ');
        }
        return order.itemSummary || '';
      };

      const autoFitColumns = (rows, headers) =>
        headers.map((h) => {
          const maxLen = Math.max(
            h.length,
            ...rows.map((r) => String(r[h] ?? '').length)
          );
          return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
        });

      const wb = XLSX.utils.book_new();

      const orderHeaders = [
        'Order ID',
        'Date & Time (IST)',
        'Customer Name',
        'Phone',
        'Email',
        'City',
        'PIN Code',
        'Address',
        'Landmark',
        'Live GPS Map URL',
        'Items Ordered',
        'Gift Card Message',
        'Total Amount (INR)',
        'Payment Status',
        'Payment Method',
        'Fulfillment Status'
      ];

      const orderRows = orders.map((o) => ({
        'Order ID': String(o.orderId || o.orderNumber || ''),
        'Date & Time (IST)': formatIstDate(o.createdAtMs, o.createdAt),
        'Customer Name': String(o.customerName || o.customer?.name || ''),
        Phone: String(o.phone || o.customer?.phone || ''),
        Email: String(o.email || o.customer?.email || ''),
        City: String(o.city || o.customer?.city || ''),
        'PIN Code': String(o.pincode || o.customer?.pincode || ''),
        Address: String(o.address || o.customer?.address || ''),
        Landmark: String(o.landmark || o.customer?.landmark || ''),
        'Live GPS Map URL': String(o.liveLocation?.mapUrl || o.customer?.liveLocation?.mapUrl || ''),
        'Items Ordered': buildItemSummary(o),
        'Gift Card Message': String(o.giftMessage || ''),
        'Total Amount (INR)': Number(o.totalAmount) || 0,
        'Payment Status': String(o.paymentStatus || ''),
        'Payment Method': String(o.paymentMethod || o.paymentChannel || ''),
        'Fulfillment Status': String(o.fulfillmentStatus || o.orderStatus || 'Confirmed')
      }));

      const orderSheet = XLSX.utils.json_to_sheet(orderRows, { header: orderHeaders });
      orderSheet['!cols'] = autoFitColumns(orderRows, orderHeaders);
      XLSX.utils.book_append_sheet(wb, orderSheet, 'Orders');

      if (corporateInquiries.length > 0) {
        const inquiryHeaders = [
          'Inquiry ID',
          'Date & Time (IST)',
          'Enquiring Person',
          'Company / Brand',
          'Phone',
          'Email',
          'Address',
          'Quantity',
          'Requirement',
          'Status'
        ];
        const inquiryRows = corporateInquiries.map((q) => ({
          'Inquiry ID': String(q.inquiryId || q._id || ''),
          'Date & Time (IST)': formatIstDate(q.createdAtMs, q.createdAt),
          'Enquiring Person': String(q.personName || ''),
          'Company / Brand': String(q.corporateName || ''),
          Phone: String(q.phone || ''),
          Email: String(q.email || ''),
          Address: String(q.address || ''),
          Quantity: String(q.quantity || ''),
          Requirement: String(q.requirement || ''),
          Status: String(q.status || 'New')
        }));
        const inquirySheet = XLSX.utils.json_to_sheet(inquiryRows, { header: inquiryHeaders });
        inquirySheet['!cols'] = autoFitColumns(inquiryRows, inquiryHeaders);
        XLSX.utils.book_append_sheet(wb, inquirySheet, 'Catalogue Requests');
      }

      const fileName = `Baskea_Orders_Database_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(wb, fileName);
      showToast('Downloaded Baskea Excel Workbook (.xlsx)');
    } catch (err) {
      console.error('Excel export failed:', err);
      showToast('Could not generate Excel file. Please try again.');
    }
  };

  const exportDatabaseJSON = () => {
    if (orders.length === 0) {
      showToast('No orders in database yet to export.');
      return;
    }
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(orders, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute(
      'download',
      `Baskea_Orders_Database_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Downloaded Baskea Order Database (.JSON)');
  };

  const adminMetrics = useMemo(() => {
    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const paidOrders = orders.filter((o) => o.paymentStatus === 'PAID');
    const paidRevenue = paidOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const codOrdersCount = orders.filter((o) => o.paymentStatus === 'COD_PENDING').length;
    return {
      totalOrders: orders.length,
      totalRevenue,
      paidCount: paidOrders.length,
      paidRevenue,
      codOrdersCount
    };
  }, [orders]);

  const filteredAdminOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus =
        adminStatusFilter === 'ALL' ||
        (adminStatusFilter === 'PAID' && o.paymentStatus === 'PAID') ||
        (adminStatusFilter === 'COD' && o.paymentStatus === 'COD_PENDING') ||
        o.fulfillmentStatus === adminStatusFilter;

      const q = adminSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (o.orderId || '').toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.phone || '').includes(q) ||
        (o.city || '').toLowerCase().includes(q) ||
        (o.razorpayPaymentId || '').toLowerCase().includes(q);

      return matchesStatus && matchesSearch;
    });
  }, [orders, adminStatusFilter, adminSearch]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F2421] font-sans selection:bg-[#1B3B2B] selection:text-[#FAF7F2]">
      <OpeningCurtain
        curtainOpen={curtainOpen}
        curtainPulling={curtainPulling}
        onReveal={handleCurtainReveal}
      />

      {toastNotification && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1B3B2B] text-[#FAF7F2] px-5 py-3.5 rounded-xl shadow-2xl border border-[#C5A059]/40 flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-[#C5A059] shrink-0" />
          <span className="text-sm font-medium">{toastNotification}</span>
        </div>
      )}

      <Header
        activeView={activeView}
        setActiveView={setActiveView}
        isOwnerAuthenticated={isOwnerAuthenticated}
        handleOwnerLogout={handleOwnerLogout}
        selectedCategory={selectedCategory}
        handleSelectCategoryTab={handleSelectCategoryTab}
        categoryCounts={categoryCounts}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        customerProfile={customerProfile}
        accountDropdownOpen={accountDropdownOpen}
        setAccountDropdownOpen={setAccountDropdownOpen}
        openCustomerProfileModal={openCustomerProfileModal}
        setMyOrdersModalOpen={setMyOrdersModalOpen}
        customerOrdersCount={customerOrders.length}
        handleCustomerLogout={handleCustomerLogout}
        openLoginModal={() => {
          setPendingCheckoutAfterLogin(false);
          setAuthMode('login');
          setAuthModalOpen(true);
        }}
        setIsCartOpen={setIsCartOpen}
        cartCount={cartCount}
      />

      {activeView === 'storefront' || !isOwnerAuthenticated ? (
        selectedProductPage ? (
          <ProductDetailPage
            product={selectedProductPage}
            onBack={() => setSelectedProductPage(null)}
            pdpQuantity={pdpQuantity}
            setPdpQuantity={setPdpQuantity}
            pdpSelectedAddons={pdpSelectedAddons}
            togglePdpAddon={togglePdpAddon}
            giftMessageMode={giftMessageMode}
            setGiftMessageMode={setGiftMessageMode}
            selectedDefaultMessage={selectedDefaultMessage}
            setSelectedDefaultMessage={setSelectedDefaultMessage}
            giftMessage={giftMessage}
            setGiftMessage={setGiftMessage}
            addToCart={addToCart}
            setIsCartOpen={setIsCartOpen}
          />
        ) : (
          <main>
            <HeroSlideshow
              currentSlide={currentSlide}
              setCurrentSlide={setCurrentSlide}
              setIsSlidePaused={setIsSlidePaused}
              triggerHoverSlide={triggerHoverSlide}
              handleSelectCategoryTab={handleSelectCategoryTab}
              openProductDetailPage={openProductDetailPage}
              hampersCatalog={liveHampersCatalog}
            />

            <section
              id="curated-collection"
              className="scroll-mt-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#9E7B36]">
                    {selectedCategory === 'All Hampers'
                      ? 'The Signature Collection'
                      : `Category • ${selectedCategory}`}
                  </span>
                  <h2 className="font-serif-editorial text-3xl sm:text-4xl font-bold text-[#1B3B2B] mt-1">
                    {selectedCategory === 'Make Your Own Hamper'
                      ? 'Make Your Own Bespoke Hamper'
                      : selectedCategory === 'Trunks & Baskets'
                      ? 'Signature Trunks, Gift Boxes & Baskets'
                      : selectedCategory === 'All Hampers'
                      ? 'Curated Gift Hampers & Keepsake Boxes'
                      : `${selectedCategory} Hampers & Keepsakes`}
                  </h2>
                  {selectedCategory === 'Trunks & Baskets' && (
                    <p className="text-xs sm:text-sm text-[#5A5F5C] mt-1.5 max-w-2xl">
                      Handcrafted keepsake trunks, magnetic gift boxes, and woven wicker baskets sold standalone—without any items inside—ready for your own personal, wedding, or corporate curation.
                    </p>
                  )}
                </div>

                {selectedCategory !== 'All Hampers' && (
                  <button
                    onClick={() => setSelectedCategory('All Hampers')}
                    className="self-start md:self-auto text-xs font-semibold text-[#1B3B2B] underline decoration-[#C5A059] underline-offset-4 hover:text-[#8E6D2F]"
                  >
                    View All {liveHampersCatalog.length} Hampers
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-8">
                {CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition border ${
                        isActive
                          ? 'bg-[#1B3B2B] text-[#FAF7F2] border-[#1B3B2B] shadow-2xs'
                          : 'bg-white text-[#3B403D] border-[#E0D7C3] hover:border-[#1B3B2B]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              {selectedCategory === 'Make Your Own Hamper' ? (
                <CustomHamperBuilder
                  selectedCustomBox={selectedCustomBox}
                  setSelectedCustomBox={setSelectedCustomBox}
                  selectedCustomAddons={selectedCustomAddons}
                  toggleCustomAddon={toggleCustomAddon}
                  customHamperTitle={customHamperTitle}
                  setCustomHamperTitle={setCustomHamperTitle}
                  customHamperTotal={customHamperTotal}
                  handleAddCustomHamperToCart={handleAddCustomHamperToCart}
                />
              ) : filteredHampers.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E5DEC9] p-12 text-center">
                  <p className="font-serif-editorial text-2xl text-[#1B3B2B]">
                    No hampers match your search criteria.
                  </p>
                  <button
                    onClick={() => {
                      setSelectedCategory('All Hampers');
                      setSearchQuery('');
                    }}
                    className="mt-4 bg-[#1B3B2B] text-white px-5 py-2.5 rounded-full text-sm font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
                  {filteredHampers.map((hamper) => (
                    <div
                      key={hamper.id}
                      className="group bg-white rounded-2xl border border-[#E6DEC8] overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-xl hover:border-[#C5A059] transition duration-300"
                    >
                      <div>
                        <div
                          onClick={() => openProductDetailPage(hamper)}
                          className={`relative h-52 ${
                            hamper.images?.[0]
                              ? 'bg-[#152D21]'
                              : `bg-gradient-to-br ${hamper.accentGradient}`
                          } p-5 flex flex-col justify-between cursor-pointer overflow-hidden`}
                        >
                          {hamper.images?.[0] && (
                            <>
                              <img
                                src={hamper.images[0]}
                                alt={hamper.name}
                                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/35" />
                            </>
                          )}

                          <div className="flex items-center justify-between z-10">
                            <span className="bg-[#FAF7F2]/95 text-[#1B3B2B] text-[11px] font-bold px-3 py-1 rounded-full shadow-sm">
                              {hamper.inStock === false ? 'Out of Stock' : hamper.badge}
                            </span>
                            {hamper.weight && (
                              <span className="text-[11px] font-medium text-white/95 bg-black/45 px-2.5 py-0.5 rounded-full">
                                {hamper.weight}
                              </span>
                            )}
                          </div>

                          {!hamper.images?.[0] && (
                            <div className="my-auto flex flex-col items-center justify-center transform group-hover:scale-105 transition duration-300 z-10">
                              <Gift
                                className="w-14 h-14 opacity-90"
                                style={{ color: hamper.iconAccent }}
                                strokeWidth={1.3}
                              />
                              <span className="text-[10px] uppercase tracking-[0.22em] text-white/80 mt-2 font-medium">
                                {hamper.category}
                              </span>
                            </div>
                          )}

                          <div className="text-center z-10 mt-auto">
                            <span className="inline-block text-[11px] font-semibold text-white/95 underline decoration-[#C5A059] underline-offset-4 drop-shadow">
                              {hamper.isBoxOnly
                                ? 'View Box / Basket Details'
                                : `View Details & Customize (${(hamper.contents || []).length} Items)`}
                            </span>
                          </div>
                        </div>

                        <div className="p-5">
                          <h3
                            onClick={() => openProductDetailPage(hamper)}
                            className="font-serif-editorial text-xl font-bold text-[#1B3B2B] leading-snug cursor-pointer group-hover:text-[#8E6D2F] transition"
                          >
                            {hamper.name}
                          </h3>
                          <p className="text-xs text-[#5E6360] mt-1.5 line-clamp-2 leading-relaxed">
                            {hamper.tagline}
                          </p>

                          <div className="mt-3.5 pt-3 border-t border-[#F0EAE0] space-y-1">
                            {hamper.isBoxOnly ? (
                              <>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E6D2F] block">
                                  Box / Basket Only (No Items Inside):
                                </span>
                                <ul className="text-xs text-[#3E4340] space-y-1">
                                  {(hamper.specs || []).slice(0, 2).map((spec, idx) => (
                                    <li key={idx} className="flex items-start gap-1.5 truncate">
                                      <span className="text-[#C5A059] font-bold">•</span>
                                      <span className="truncate">
                                        {spec.label}: {spec.value}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </>
                            ) : (
                              <>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E6D2F] block">
                                  Inside This Hamper:
                                </span>
                                <ul className="text-xs text-[#3E4340] space-y-1">
                                  {hamper.contents.slice(0, 2).map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-1.5 truncate">
                                      <span className="text-[#C5A059] font-bold">•</span>
                                      <span className="truncate">{item}</span>
                                    </li>
                                  ))}
                                  {hamper.contents.length > 2 && (
                                    <li
                                      onClick={() => openProductDetailPage(hamper)}
                                      className="text-[11px] font-semibold text-[#1B3B2B] cursor-pointer hover:underline pl-3"
                                    >
                                      + {hamper.contents.length - 2} more artisanal items...
                                    </li>
                                  )}
                                </ul>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs text-[#8D8980] line-through block">
                            {formatINR(hamper.originalPrice)}
                          </span>
                          <span className="text-lg font-bold text-[#1B3B2B]">
                            {formatINR(hamper.price)}
                          </span>
                        </div>

                        <button
                          onClick={() => openProductDetailPage(hamper)}
                          className="bg-[#1B3B2B] hover:bg-[#29553F] text-[#FAF7F2] text-xs font-semibold px-4 py-2.5 rounded-full transition flex items-center gap-1.5 shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#C5A059]" />
                          Add to Bag
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section
              id="corporate-concierge-banner"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16"
            >
              <div className="bg-[#1B3B2B] rounded-3xl p-8 sm:p-12 text-[#FAF7F2] flex flex-col lg:flex-row items-center justify-between gap-8 border border-[#C5A059]/40">
                <div className="space-y-3 max-w-2xl">
                  <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#C5A059]">
                    Báskea Concierge • Corporate & Weddings
                  </span>
                  <h2 className="font-serif-editorial text-3xl sm:text-4xl font-bold">
                    Planning Bulk Festive Hampers or Wedding Trousseau Trunks?
                  </h2>
                  <p className="text-sm text-[#D7DFDA] leading-relaxed">
                    Custom brand sleeves, gold-embossed ribbons, and multi-address Pan-India
                    doorstep dispatch with GST invoicing.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    onClick={() => setCorporateModalOpen(true)}
                    className="bg-[#C5A059] hover:bg-[#D5B16B] text-[#1B3B2B] font-bold text-sm px-6 py-3.5 rounded-full transition"
                  >
                    Request Catalogue
                  </button>
                </div>
              </div>
            </section>
          </main>
        )
      ) : (
        <AdminDatabaseDashboard
          ownerProfile={ownerProfile}
          onOpenOwnerSecurity={() => setOwnerSecurityModalOpen(true)}
          adminMetrics={adminMetrics}
          exportDatabaseExcel={exportDatabaseExcel}
          exportDatabaseJSON={exportDatabaseJSON}
          adminSearch={adminSearch}
          setAdminSearch={setAdminSearch}
          adminStatusFilter={adminStatusFilter}
          setAdminStatusFilter={setAdminStatusFilter}
          dbLoading={dbLoading}
          allOrders={orders}
          filteredAdminOrders={filteredAdminOrders}
          handleStatusChange={handleStatusChange}
          handleDeleteOrder={handleDeleteOrder}
          handleBulkDeleteOrders={handleBulkDeleteOrders}
          corporateInquiries={corporateInquiries}
          handleCorporateStatusChange={handleCorporateStatusChange}
          handleDeleteCorporateInquiry={handleDeleteCorporateInquiry}
          managedProducts={allManageableProducts}
          isUsingDefaultCatalog={!hasDbProducts}
          handleSeedDefaultProducts={handleSeedDefaultProducts}
          handleSaveProduct={handleSaveProduct}
          handleDeleteProduct={handleDeleteProduct}
          handleToggleProductStock={handleToggleProductStock}
          setActiveView={setActiveView}
        />
      )}

      <Footer
        setActiveView={setActiveView}
        setSelectedCategory={setSelectedCategory}
        setSelectedProductPage={setSelectedProductPage}
        setPolicyModal={setPolicyModal}
        isOwnerAuthenticated={isOwnerAuthenticated}
        openOwnerLogin={() => {
          setOwnerLoginModalOpen(true);
        }}
      />

      <OwnerLoginModal
        isOpen={ownerLoginModalOpen}
        onClose={() => setOwnerLoginModalOpen(false)}
        apiUrl={API_URL}
        onAuthSuccess={handleOwnerAuthSuccess}
      />

      <OwnerSecurityModal
        isOpen={ownerSecurityModalOpen}
        onClose={() => setOwnerSecurityModalOpen(false)}
        apiUrl={API_URL}
        ownerProfile={ownerProfile}
        tokenStorageKey={OWNER_TOKEN_STORAGE_KEY}
        onCredentialsUpdated={({ token, owner }) => {
          if (token) {
            sessionStorage.setItem(OWNER_TOKEN_STORAGE_KEY, token);
          }
          if (owner) {
            setOwnerProfile(owner);
          }
          showToast('Owner Login ID & password updated successfully');
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        freeShippingThreshold={freeShippingThreshold}
        shippingFee={shippingFee}
        orderTotal={orderTotal}
        amountToFreeShipping={amountToFreeShipping}
        updateCartQty={updateCartQty}
        removeFromCart={removeFromCart}
        giftMessageMode={giftMessageMode}
        setGiftMessageMode={setGiftMessageMode}
        selectedDefaultMessage={selectedDefaultMessage}
        setSelectedDefaultMessage={setSelectedDefaultMessage}
        giftMessage={giftMessage}
        setGiftMessage={setGiftMessage}
        isCustomerLoggedIn={Boolean(customerProfile)}
        onProceedCheckout={() => {
          setIsCartOpen(false);
          if (!customerProfile || !sessionStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY)) {
            setPendingCheckoutAfterLogin(true);
            setAuthMode('login');
            setAuthModalOpen(true);
            showToast('Please sign in or create an account before placing an order.');
            return;
          }
          syncCustomerCheckoutForm(customerProfile);
          setFormError('');
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        apiUrl={API_URL}
        onSubmit={handleProceedToPayment}
        formError={formError}
        customerForm={customerForm}
        setCustomerForm={setCustomerForm}
        hasSavedProfileAddress={Boolean(
          customerProfile &&
            (customerProfile.address ||
              customerProfile.landmark ||
              customerProfile.city ||
              customerProfile.pincode ||
              customerProfile.liveLocation?.lat != null)
        )}
        cart={cart}
        giftMessage={giftMessage}
        giftMessageMode={giftMessageMode}
        cartSubtotal={cartSubtotal}
        shippingFee={shippingFee}
        orderTotal={orderTotal}
        isSubmittingOrder={isSubmittingOrder}
      />

      <CustomerAuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingCheckoutAfterLogin(false);
        }}
        apiUrl={API_URL}
        initialMode={authMode}
        noticeMessage={
          pendingCheckoutAfterLogin
            ? 'Please sign in or create a Báskea account to continue to checkout and place your order.'
            : ''
        }
        onAuthSuccess={handleCustomerAuthSuccess}
      />

      <CustomerProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        apiUrl={API_URL}
        tokenStorageKey={CUSTOMER_TOKEN_STORAGE_KEY}
        customerProfile={customerProfile}
        customerOrdersCount={customerOrders.length}
        onOpenOrders={() => {
          setProfileModalOpen(false);
          setMyOrdersModalOpen(true);
        }}
        profileEditForm={profileEditForm}
        setProfileEditForm={setProfileEditForm}
        handleSaveCustomerProfile={handleSaveCustomerProfile}
        isSavingProfile={isSavingProfile}
        onCredentialsUpdated={({ token, customer }) => {
          if (token) {
            sessionStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, token);
          }
          if (customer) {
            setCustomerProfile(customer);
            syncCustomerCheckoutForm(customer);
          }
          showToast('Login ID & password updated!');
        }}
        handleCustomerLogout={handleCustomerLogout}
      />

      <MyOrdersModal
        isOpen={myOrdersModalOpen}
        onClose={() => setMyOrdersModalOpen(false)}
        customerProfile={customerProfile}
        customerOrders={customerOrders}
      />

      <RazorpayModal
        isOpen={razorpayModalOpen}
        onClose={() => setRazorpayModalOpen(false)}
        customerForm={customerForm}
        orderTotal={orderTotal}
        razorpayTab={razorpayTab}
        setRazorpayTab={setRazorpayTab}
        upiId={upiId}
        setUpiId={setUpiId}
        cardDetails={cardDetails}
        setCardDetails={setCardDetails}
        selectedBank={selectedBank}
        setSelectedBank={setSelectedBank}
        isProcessingPayment={isProcessingPayment}
        onSuccess={handleRazorpaySuccess}
      />

      <OrderConfirmationModal
        completedOrder={completedOrder}
        onClose={() => setCompletedOrder(null)}
        isOwnerAuthenticated={isOwnerAuthenticated}
        onOpenOwnerPortal={() => {
          setCompletedOrder(null);
          setActiveView('admin');
        }}
      />

      <AiConciergeChat
        isChatOpen={isChatOpen}
        setIsChatOpen={setIsChatOpen}
        chatMessages={chatMessages}
        isChatLoading={isChatLoading}
        chatEndRef={chatEndRef}
        chatInput={chatInput}
        setChatInput={setChatInput}
        handleSendChatMessage={handleSendChatMessage}
        openProductDetailPage={openProductDetailPage}
        addToCart={addToCart}
      />

      <PolicyModals
        activePolicy={policyModal}
        onChangePolicy={(nextPolicy) => setPolicyModal(nextPolicy)}
        onOpenCorporateModal={() => {
          setPolicyModal(null);
          setCorporateModalOpen(true);
        }}
        onClose={() => setPolicyModal(null)}
      />

      <CorporateInquiryModal
        isOpen={corporateModalOpen}
        onClose={() => setCorporateModalOpen(false)}
        apiUrl={API_URL}
        customerProfile={customerProfile}
        onSubmitted={(inq) => {
          if (isOwnerAuthenticated && inq) {
            setCorporateInquiries((prev) => [inq, ...prev]);
          }
          showToast(`Corporate Catalogue Request ${inq?.inquiryId || ''} submitted!`);
        }}
      />
    </div>
  );
}
