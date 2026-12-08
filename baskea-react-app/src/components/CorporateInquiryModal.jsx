import React, { useEffect, useState } from 'react';
import {
  X,
  Building2,
  Send,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Sparkles
} from 'lucide-react';

const QUANTITY_PRESETS = ['25 – 50 Units', '50 – 100 Units', '100 – 250 Units', '250+ Units'];

export default function CorporateInquiryModal({
  isOpen,
  onClose,
  apiUrl,
  customerProfile,
  onSubmitted
}) {
  const [form, setForm] = useState({
    personName: '',
    corporateName: '',
    phone: '',
    email: '',
    address: '',
    quantity: '',
    requirement: ''
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSubmittedInquiry(null);
    setForm((prev) => ({
      ...prev,
      personName: prev.personName || customerProfile?.fullName || '',
      phone: prev.phone || customerProfile?.phone || '',
      email: prev.email || customerProfile?.email || ''
    }));
  }, [isOpen, customerProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    setErrorMsg('');
    setSubmittedInquiry(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanPhone = form.phone.replace(/\D/g, '');
    if (!form.personName.trim()) {
      setErrorMsg('Please enter the name of the person enquiring.');
      return;
    }
    if (!form.corporateName.trim()) {
      setErrorMsg('Please enter your corporate / company name.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit mobile / contact number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!form.address.trim()) {
      setErrorMsg('Please enter your corporate office or delivery address.');
      return;
    }
    if (!form.quantity.trim()) {
      setErrorMsg('Please enter or choose the required quantity.');
      return;
    }
    if (!form.requirement.trim()) {
      setErrorMsg('Please share brief details about your gifting requirement.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/api/corporate-inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personName: form.personName.trim(),
          corporateName: form.corporateName.trim(),
          phone: cleanPhone,
          email: form.email.trim(),
          address: form.address.trim(),
          quantity: form.quantity.trim(),
          requirement: form.requirement.trim()
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.message || 'Could not submit your inquiry. Please try again.');
        return;
      }

      setSubmittedInquiry(data.inquiry);
      setForm({
        personName: '',
        corporateName: '',
        phone: '',
        email: '',
        address: '',
        quantity: '',
        requirement: ''
      });
      if (onSubmitted) onSubmitted(data.inquiry);
    } catch {
      setErrorMsg('Could not reach the server. Please try again or call +91 8744882317.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF7F2] rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-[#C5A059]/60"
      >
        <div className="bg-[#152D21] text-[#FAF7F2] px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" />
              Báskea Corporate &amp; Bulk Concierge
            </span>
            <h3 className="font-serif-editorial text-2xl sm:text-3xl font-bold mt-0.5">
              Request Corporate Catalogue
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close corporate inquiry modal"
            className="p-2 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedInquiry ? (
          <div className="p-6 sm:p-8 text-center space-y-5 overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#8E6D2F]">
                Catalogue Request Received
              </span>
              <h4 className="font-serif-editorial text-3xl font-bold text-[#1B3B2B] mt-1">
                Thank You, {submittedInquiry.personName}!
              </h4>
              <p className="text-xs sm:text-sm text-[#5A5F5C] mt-1.5 leading-relaxed">
                Our New Delhi Corporate Concierge team has received your inquiry for{' '}
                <strong className="text-[#1B3B2B]">
                  {submittedInquiry.corporateName}
                </strong>{' '}
                and will share our curated catalogue &amp; custom quote shortly.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9] text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#6E7370]">Inquiry Reference ID:</span>
                <span className="font-bold text-[#1B3B2B]">
                  {submittedInquiry.inquiryId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E7370]">Company:</span>
                <span className="font-semibold text-[#1F2421]">
                  {submittedInquiry.corporateName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E7370]">Estimated Quantity:</span>
                <span className="font-semibold text-[#1B3B2B]">
                  {submittedInquiry.quantity}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <a
                href={`https://wa.me/918744882317?text=${encodeURIComponent(
                  `Hi Báskea Corporate Concierge, I just submitted Catalogue Inquiry ${submittedInquiry.inquiryId} for ${submittedInquiry.corporateName} (${submittedInquiry.quantity}).`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 rounded-full text-xs sm:text-sm transition inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Connect on WhatsApp
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] font-bold py-3 rounded-full text-xs sm:text-sm transition"
              >
                Continue Exploring
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-6 space-y-4 overflow-y-auto"
          >
            <div className="bg-[#F4EFE4] border border-[#DFD5BE] rounded-xl px-4 py-3 text-xs text-[#3B403D] flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#8E6D2F] shrink-0 mt-0.5" />
              <span>
                Share your corporate or bulk gifting requirements below. We offer
                custom logo sleeves, gold-embossed ribbons, GST invoicing, and
                Pan-India multi-address dispatch.
              </span>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Person Enquiring Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.personName}
                  onChange={(e) =>
                    setForm({ ...form, personName: e.target.value })
                  }
                  placeholder="e.g., Rohan Mehta"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Corporate / Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.corporateName}
                  onChange={(e) =>
                    setForm({ ...form, corporateName: e.target.value })
                  }
                  placeholder="e.g., Horizon Ventures Pvt. Ltd."
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Contact Number (10-digit) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })
                  }
                  placeholder="9811472910"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Business Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="rohan@company.com"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Corporate / Delivery Address *
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Office tower, Sector / Locality, City & PIN Code"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Estimated Quantities Required *
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {QUANTITY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setForm({ ...form, quantity: preset })}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition ${
                      form.quantity === preset
                        ? 'bg-[#1B3B2B] text-[#FAF7F2] border-[#1B3B2B]'
                        : 'bg-white text-[#4A4F4C] border-[#D8CEB8] hover:border-[#1B3B2B]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                placeholder="e.g., 120 hampers or 200 standalone trunks"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Requirement Details (Occasion, Budget per Box, Branding) *
              </label>
              <textarea
                rows={3}
                required
                value={form.requirement}
                onChange={(e) =>
                  setForm({ ...form, requirement: e.target.value })
                }
                placeholder="e.g., Diwali executive gifting hampers around ₹2,500–₹3,500 per box with company logo ribbon & GST invoice, delivery by Oct 20..."
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-60 text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C5A059]" />
              ) : (
                <Send className="w-4 h-4 text-[#C5A059]" />
              )}
              {isSubmitting
                ? 'Submitting Request...'
                : 'Submit Corporate Catalogue Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
