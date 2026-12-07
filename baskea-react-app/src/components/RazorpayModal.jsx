import React from 'react';
import {
  ShieldCheck,
  X,
  Smartphone,
  CreditCard,
  Building2
} from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function RazorpayModal({
  isOpen,
  onClose,
  customerForm,
  orderTotal,
  razorpayTab,
  setRazorpayTab,
  upiId,
  setUpiId,
  cardDetails,
  setCardDetails,
  selectedBank,
  setSelectedBank,
  isProcessingPayment,
  onSuccess
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
        <div className="bg-[#072654] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1B3B2B] border border-[#C5A059] flex items-center justify-center font-serif-editorial font-bold text-xl text-[#FAF7F2]">
              B
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base">Báskea Gifting</span>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <span className="text-xs text-blue-200">
                Razorpay Trusted Business • Test Mode
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/75 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#F4F7FB] px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-600 font-medium">
            {customerForm.phone} • {customerForm.email}
          </span>
          <span className="text-base font-bold text-[#072654]">
            {formatINR(orderTotal)}
          </span>
        </div>

        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setRazorpayTab('upi')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              razorpayTab === 'upi'
                ? 'border-[#2B84EA] text-[#072654] bg-white'
                : 'border-transparent text-slate-500'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            UPI / QR
          </button>
          <button
            type="button"
            onClick={() => setRazorpayTab('card')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              razorpayTab === 'card'
                ? 'border-[#2B84EA] text-[#072654] bg-white'
                : 'border-transparent text-slate-500'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Card
          </button>
          <button
            type="button"
            onClick={() => setRazorpayTab('netbanking')}
            className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
              razorpayTab === 'netbanking'
                ? 'border-[#2B84EA] text-[#072654] bg-white'
                : 'border-transparent text-slate-500'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            NetBanking
          </button>
        </div>

        <div className="p-5 space-y-4">
          {razorpayTab === 'upi' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="w-20 h-20 bg-white p-2 rounded-lg border border-slate-300 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 60 60" className="w-full h-full fill-[#072654]">
                    <rect x="4" y="4" width="18" height="18" rx="2" />
                    <rect x="8" y="8" width="10" height="10" fill="white" />
                    <rect x="10" y="10" width="6" height="6" />
                    <rect x="38" y="4" width="18" height="18" rx="2" />
                    <rect x="42" y="8" width="10" height="10" fill="white" />
                    <rect x="44" y="10" width="6" height="6" />
                    <rect x="4" y="38" width="18" height="18" rx="2" />
                    <rect x="8" y="42" width="10" height="10" fill="white" />
                    <rect x="10" y="44" width="6" height="6" />
                    <rect x="26" y="8" width="6" height="6" />
                    <rect x="26" y="20" width="6" height="12" />
                    <rect x="38" y="28" width="12" height="6" />
                    <rect x="28" y="40" width="10" height="10" />
                    <rect x="44" y="44" width="10" height="10" />
                  </svg>
                </div>
                <div className="text-xs space-y-1">
                  <span className="font-bold text-slate-800 block">
                    Scan with any UPI App
                  </span>
                  <span className="text-slate-500 block">
                    Google Pay, PhonePe, Paytm, BHIM
                  </span>
                  <span className="inline-block text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded">
                    Instant Database Webhook Sync
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Or Enter UPI ID / VPA
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okicici"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#2B84EA]"
                />
              </div>
            </div>
          )}

          {razorpayTab === 'card' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Card Number (Test Visa)
                </label>
                <input
                  type="text"
                  value={cardDetails.number}
                  onChange={(e) =>
                    setCardDetails({ ...cardDetails, number: e.target.value })
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expiry
                  </label>
                  <input
                    type="text"
                    value={cardDetails.expiry}
                    onChange={(e) =>
                      setCardDetails({ ...cardDetails, expiry: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CVV
                  </label>
                  <input
                    type="password"
                    maxLength={3}
                    value={cardDetails.cvv}
                    onChange={(e) =>
                      setCardDetails({ ...cardDetails, cvv: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {razorpayTab === 'netbanking' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Select Indian Bank
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank'].map(
                  (bank) => (
                    <button
                      key={bank}
                      type="button"
                      onClick={() => setSelectedBank(bank)}
                      className={`p-2.5 rounded-lg border text-xs font-semibold text-left ${
                        selectedBank === bank
                          ? 'border-[#2B84EA] bg-blue-50 text-[#072654]'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {bank}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={isProcessingPayment}
            onClick={onSuccess}
            className="w-full bg-[#2B84EA] hover:bg-[#1E70D1] text-white font-bold py-3.5 rounded-xl text-sm transition shadow-md flex items-center justify-center gap-2"
          >
            {isProcessingPayment
              ? 'Verifying Signature & Preparing Order...'
              : `Pay Now ${formatINR(orderTotal)}`}
          </button>
        </div>
      </div>
    </div>
  );
}