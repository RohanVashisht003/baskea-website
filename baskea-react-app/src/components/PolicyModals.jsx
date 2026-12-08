import React, { useEffect } from 'react';
import {
  X,
  FileText,
  ShieldCheck,
  RotateCcw,
  Truck,
  MapPin,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  Building2
} from 'lucide-react';

const POLICY_TABS = [
  { id: 'terms', label: 'Terms & Conditions', icon: FileText },
  { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'refund', label: 'Refund & Cancellation', icon: RotateCcw },
  { id: 'contact', label: 'Shipping & Contact Us', icon: Truck }
];

export default function PolicyModals({
  activePolicy,
  onChangePolicy,
  onOpenCorporateModal,
  onClose
}) {
  useEffect(() => {
    if (!activePolicy) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePolicy, onClose]);

  if (!activePolicy) return null;

  const currentTab =
    POLICY_TABS.find((t) => t.id === activePolicy) || POLICY_TABS[0];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF7F2] rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#C5A059]/60"
      >
        {/* Header */}
        <div className="bg-[#152D21] text-[#FAF7F2] px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] font-semibold">
              Báskea Policies &amp; Customer Care
            </span>
            <h3 className="font-serif-editorial text-2xl sm:text-3xl font-bold">
              {currentTab.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy modal"
            className="p-2 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Policy Switcher Tabs */}
        <div className="bg-[#F2ECE0] border-b border-[#E2DAC6] px-4 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {POLICY_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activePolicy;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangePolicy(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                  isActive
                    ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
                    : 'bg-white text-[#4A4F4C] border border-[#DDD4BF] hover:border-[#1B3B2B] hover:text-[#1B3B2B]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isActive ? 'text-[#C5A059]' : 'text-[#8E6D2F]'
                  }`}
                />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-xs sm:text-sm text-[#2F3632] leading-relaxed">
          {activePolicy === 'terms' && (
            <>
              <div className="bg-white border border-[#E5DEC9] rounded-2xl p-4 text-xs text-[#5A5F5C]">
                <strong className="text-[#1B3B2B]">Effective Date:</strong> December 2026 &nbsp;•&nbsp;{' '}
                <strong className="text-[#1B3B2B]">Website:</strong> https://www.baskea.com &nbsp;•&nbsp;{' '}
                <strong className="text-[#1B3B2B]">Entity:</strong> Báskea Artisanal Gifting, New Delhi, India
              </div>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  1. Acceptance of Terms
                </h4>
                <p>
                  By accessing, browsing, creating an account, or placing an order on{' '}
                  <strong>baskea.com</strong>, you agree to be bound by these Terms &amp; Conditions,
                  our Privacy Policy, Shipping Policy, and Refund &amp; Cancellation Policy. If you do
                  not agree with any part of these terms, please refrain from using our services.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  2. Customer Accounts &amp; Order Eligibility
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    An email-verified customer account (Login ID &amp; Password) is required to place
                    orders on Báskea.
                  </li>
                  <li>
                    You are responsible for providing accurate recipient details, delivery address,
                    landmark, PIN code, and an active 10-digit Indian mobile number for smooth courier
                    coordination.
                  </li>
                  <li>
                    You must be at least 18 years of age (or ordering under parental/guardian
                    supervision) to transact on our platform.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  3. Products, Handcrafted Variations &amp; Customizations
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    All Báskea hampers, artisanal treats, keepsake trunks, and woven baskets are
                    handcrafted in small batches. Minor variations in wood grain, brass finish,
                    natural weave, or ribbon shade are hallmarks of authentic craftsmanship.
                  </li>
                  <li>
                    Customers may customize hampers by including/excluding listed items, selecting
                    optional add-ons, adding gift cards, or upgrading gift wrapping. Standalone
                    items under <strong>Trunks &amp; Baskets</strong> are delivered without products
                    inside.
                  </li>
                  <li>
                    In the rare event an individual seasonal gourmet item is temporarily unavailable,
                    we will notify you or substitute it with an equivalent or higher-value artisanal
                    item of similar profile.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  4. Pricing, Taxes &amp; Payments
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    All listed prices are in Indian Rupees (INR / ₹) and are inclusive of applicable
                    GST unless specified otherwise for bulk corporate GST invoices.
                  </li>
                  <li>
                    We accept online payments via <strong>Razorpay</strong> (UPI, Credit/Debit Cards,
                    NetBanking) as well as <strong>Cash on Delivery (COD)</strong> on eligible PIN
                    codes.
                  </li>
                  <li>
                    Báskea reserves the right to cancel or refuse any order in the event of pricing
                    errors, suspected fraud, stock unavailability, or unserviceable delivery zones,
                    with a full refund issued for any prepaid amount.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  5. Intellectual Property &amp; Governing Law
                </h4>
                <p>
                  All brand assets, logos, copy, curation designs, and site software on{' '}
                  <strong>baskea.com</strong> belong to Báskea Artisanal Gifting and may not be
                  reproduced without written permission. These terms are governed by the laws of
                  India, and any disputes shall be subject to the exclusive jurisdiction of the courts
                  of <strong>New Delhi, India</strong>.
                </p>
              </section>
            </>
          )}

          {activePolicy === 'privacy' && (
            <>
              <div className="bg-white border border-[#E5DEC9] rounded-2xl p-4 text-xs text-[#5A5F5C]">
                We respect your privacy and protect your personal information in accordance with the
                Information Technology Act, 2000 and applicable Indian data protection guidelines.
              </div>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  1. Information We Collect
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Account Details:</strong> Full name, Login ID, verified email address, and
                    encrypted (hashed) password.
                  </li>
                  <li>
                    <strong>Delivery &amp; Order Information:</strong> Recipient name, 10-digit mobile
                    number, delivery address, optional landmark, city, PIN code, gift card notes, and
                    order history.
                  </li>
                  <li>
                    <strong>Optional Mobile GPS Location:</strong> On mobile devices, only when you
                    explicitly tap <em>&ldquo;Use Live GPS Location&rdquo;</em> and grant browser
                    permission, we capture coordinates to auto-fill your address and attach a delivery
                    map pin for our courier partner.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  2. How We Use Your Data
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Send email OTP verification codes for secure account creation and password recovery.</li>
                  <li>Pack, customize, ship, and deliver your gift hampers and trunks accurately.</li>
                  <li>Provide order confirmations, shipping updates, GST invoices, and customer support.</li>
                  <li>Auto-fill your saved delivery address during future checkouts for your convenience.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  3. Payment &amp; Account Security
                </h4>
                <p>
                  Báskea <strong>never stores</strong> your credit/debit card numbers, CVV, NetBanking
                  credentials, or UPI PINs. All online payments are processed securely over 256-bit
                  SSL encryption via <strong>Razorpay</strong>. Account passwords are encrypted with
                  industry-standard <code>bcrypt</code> hashing, OTPs expire automatically after 10
                  minutes, and login sessions clear automatically when you close your browser tab.
                </p>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  4. Data Sharing &amp; Your Rights
                </h4>
                <p>
                  We <strong>never sell or rent</strong> your personal information to third-party
                  marketers. We share only the minimum delivery details required with trusted courier
                  partners and payment gateways to complete your order. You may edit your saved
                  profile anytime in <strong>My Profile</strong>, or request account/data deletion by
                  emailing{' '}
                  <a
                    href="mailto:concierge@baskea.in"
                    className="font-semibold text-[#1B3B2B] underline"
                  >
                    concierge@baskea.in
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {activePolicy === 'refund' && (
            <>
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900">
                Every Báskea hamper is hand-checked and insured during transit. If anything arrives
                damaged or incorrect, we make it right immediately.
              </div>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  1. Order Cancellation Policy
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Standard Orders:</strong> You may cancel an order for a{' '}
                    <strong>100% full refund</strong> within <strong>4 hours</strong> of placing it,
                    provided the order has not yet been packed or dispatched.
                  </li>
                  <li>
                    <strong>Bespoke / Customized / Corporate Bulk Orders:</strong> Once custom
                    packing, monogramming, or ribbon personalization has started, orders cannot be
                    cancelled.
                  </li>
                  <li>
                    To cancel, call or WhatsApp <strong>+91 8744882317</strong> or email{' '}
                    <strong>concierge@baskea.in</strong> with your Báskea Order ID (e.g.,{' '}
                    <code>BSK-2026-XXXX</code>).
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  2. Return &amp; Replacement Policy
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Gourmet &amp; Perishable Hampers:</strong> Because our hampers include
                    small-batch edible delicacies (saffron, truffles, baklava, dry fruits, teas),
                    opened or perishable hampers cannot be returned for hygiene and food-safety
                    reasons.
                  </li>
                  <li>
                    <strong>Damaged, Broken, or Wrong Items:</strong> If your order arrives damaged,
                    incomplete, or incorrect, please share clear photos or a short unboxing video
                    within <strong>48 hours of delivery</strong> to <strong>concierge@baskea.in</strong>{' '}
                    or WhatsApp <strong>+91 8744882317</strong>. We will arrange a{' '}
                    <strong>free replacement or full refund</strong> promptly.
                  </li>
                  <li>
                    <strong>Standalone Trunks &amp; Baskets:</strong> Unused standalone boxes, trunks,
                    and baskets in original undamaged condition may be requested for return/exchange
                    within <strong>7 days of delivery</strong>.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B]">
                  3. Refund Processing Timeline
                </h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Prepaid Orders (Razorpay UPI / Cards / NetBanking):</strong> Approved
                    refunds are initiated within 24–48 hours and reflect in your original payment
                    source within <strong>5–7 business days</strong> (depending on your bank).
                  </li>
                  <li>
                    <strong>Cash on Delivery (COD) Orders:</strong> Approved refunds are transferred
                    via UPI or NEFT/IMPS to your verified bank account within{' '}
                    <strong>3–5 business days</strong> after receiving your details.
                  </li>
                </ul>
              </section>
            </>
          )}

          {activePolicy === 'contact' && (
            <>
              {/* Shipping Policy */}
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
                <div className="flex items-center gap-2 text-[#1B3B2B]">
                  <Truck className="w-5 h-5 text-[#C5A059]" />
                  <h4 className="font-serif-editorial text-xl font-bold">
                    Shipping &amp; Delivery Policy
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-[#FAF7F2] border border-[#EFE8D8] rounded-xl p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E6D2F] block">
                      Free Insured Shipping
                    </span>
                    <span className="font-bold text-[#1B3B2B] text-sm block mt-0.5">
                      Orders ₹2,499 &amp; Above
                    </span>
                    <span className="text-[#6E7370] block mt-0.5">
                      Flat ₹149 shipping below ₹2,499
                    </span>
                  </div>
                  <div className="bg-[#FAF7F2] border border-[#EFE8D8] rounded-xl p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E6D2F] block">
                      Hand-Packing &amp; Dispatch
                    </span>
                    <span className="font-bold text-[#1B3B2B] text-sm block mt-0.5">
                      1–2 Business Days
                    </span>
                    <span className="text-[#6E7370] block mt-0.5">
                      2–3 days for bulk corporate orders
                    </span>
                  </div>
                  <div className="bg-[#FAF7F2] border border-[#EFE8D8] rounded-xl p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E6D2F] block">
                      Estimated Transit
                    </span>
                    <span className="font-bold text-[#1B3B2B] text-sm block mt-0.5">
                      1–7 Business Days
                    </span>
                    <span className="text-[#6E7370] block mt-0.5">
                      Delhi NCR: 1–2d • Metros: 3–5d • Pan-India: 5–7d
                    </span>
                  </div>
                </div>

                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                  <li>
                    All hampers and standalone trunks are dispatched from our{' '}
                    <strong>New Delhi studio</strong> using multi-layer bubble cushioning and
                    tamper-evident outer cartons.
                  </li>
                  <li>
                    Once dispatched, tracking details and courier updates are shared on your
                    registered email / mobile number.
                  </li>
                  <li>
                    For multi-address corporate dispatch or scheduled festive/wedding delivery dates,
                    reach out to our concierge team below.
                  </li>
                </ul>
              </div>

              {/* Contact Us */}
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-5 space-y-4">
                <div className="flex items-center gap-2 text-[#1B3B2B]">
                  <Building2 className="w-5 h-5 text-[#C5A059]" />
                  <h4 className="font-serif-editorial text-xl font-bold">
                    Contact Us &amp; Corporate Concierge
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div className="bg-[#FAF7F2] border border-[#EFE8D8] rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center gap-2 font-bold text-[#1B3B2B]">
                      <MapPin className="w-4 h-4 text-[#C5A059] shrink-0" />
                      Registered Studio Address
                    </div>
                    <p className="text-[#4A4F4C] leading-relaxed">
                      Báskea Gifting Studio,
                      <br />
                      Palam, Sadh Nagar,
                      <br />
                      New Delhi – 110045, India
                    </p>
                  </div>

                  <div className="bg-[#FAF7F2] border border-[#EFE8D8] rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-[#1B3B2B]">
                      <Clock className="w-4 h-4 text-[#C5A059] shrink-0" />
                      Customer Support Hours
                    </div>
                    <p className="text-[#4A4F4C]">
                      Monday – Saturday: <strong>10:00 AM – 7:00 PM IST</strong>
                    </p>
                    <p className="text-[#6E7370]">
                      Avg. response time: within 24 business hours (Grievance &amp; Order Support).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <a
                    href="tel:+918744882317"
                    className="inline-flex items-center gap-2 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] text-xs font-bold px-4 py-2.5 rounded-full transition shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C5A059]" />
                    Call +91 8744882317
                  </a>
                  <a
                    href="https://wa.me/918744882317?text=Hi%20B%C3%A1skea%20Concierge%2C%20I%20would%20like%20help%20with%20an%20order%20or%20corporate%20catalogue."
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-4 py-2.5 rounded-full transition shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp Concierge
                  </a>
                  <a
                    href="mailto:concierge@baskea.in?subject=B%C3%A1skea%20Inquiry"
                    className="inline-flex items-center gap-2 bg-white hover:bg-[#F4EFE4] text-[#1B3B2B] border border-[#D4C9B2] text-xs font-bold px-4 py-2.5 rounded-full transition"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#8E6D2F]" />
                    concierge@baskea.in
                  </a>
                  {onOpenCorporateModal && (
                    <button
                      type="button"
                      onClick={onOpenCorporateModal}
                      className="inline-flex items-center gap-2 bg-[#C5A059] hover:bg-[#D5B16B] text-[#1B3B2B] text-xs font-bold px-4 py-2.5 rounded-full transition shadow-sm"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      Request Corporate Catalogue
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#F2ECE0] border-t border-[#E2DAC6] px-6 py-3.5 flex items-center justify-between text-xs shrink-0">
          <span className="text-[#6E7370]">
            © 2026 Báskea Artisanal Gifting • New Delhi
          </span>
          <button
            type="button"
            onClick={onClose}
            className="bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] font-bold px-5 py-2 rounded-full transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
