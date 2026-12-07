import React from 'react';
import { ShieldCheck, MapPin, Phone, Mail, Lock } from 'lucide-react';
import { CATEGORIES } from '../data/catalogData';

export default function Footer({
  setActiveView,
  setSelectedCategory,
  setSelectedProductPage,
  setPolicyModal,
  isOwnerAuthenticated,
  openOwnerLogin
}) {
  return (
    <footer className="bg-[#152D21] text-[#D8DFDB] border-t border-[#C5A059]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-3">
            <span className="font-serif-editorial text-3xl font-bold text-[#FAF7F2] block">
              Báskea
            </span>
            <p className="text-xs text-[#B5C2BC] leading-relaxed">
              Curated luxury gift hampers, artisanal gourmet trunks, and bespoke
              corporate gifting crafted with care in New Delhi NCR.
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs text-[#C5A059]">
              <ShieldCheck className="w-4 h-4" />
              <span>256-Bit SSL & Razorpay Verified Checkout</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C5A059] mb-4">
              Curated Collections
            </h4>
            <ul className="space-y-2.5 text-xs">
              {CATEGORIES.slice(1).map((cat) => (
                <li key={cat}>
                  <button
                    onClick={() => {
                      setSelectedProductPage(null);
                      setActiveView('storefront');
                      setSelectedCategory(cat);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hover:text-white transition"
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C5A059] mb-4">
              Policies & Compliance
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <button
                  onClick={() => setPolicyModal('terms')}
                  className="hover:text-white transition"
                >
                  Terms & Conditions
                </button>
              </li>
              <li>
                <button
                  onClick={() => setPolicyModal('privacy')}
                  className="hover:text-white transition"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => setPolicyModal('refund')}
                  className="hover:text-white transition"
                >
                  Refund, Return & Cancellation Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => setPolicyModal('contact')}
                  className="hover:text-white transition"
                >
                  Shipping Policy & Contact Us
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#C5A059] mb-4">
              Studio & Support
            </h4>
            <ul className="space-y-3 text-xs text-[#C5D0CA]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C5A059] shrink-0 mt-0.5" />
                <span>
                  Báskea Gifting Studio, Palam, Sadh Nagar,
                  New Delhi – 110045, India
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#C5A059] shrink-0" />
                <span>+91 8744882317 (Mon–Sat, 10 AM – 7 PM)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#C5A059] shrink-0" />
                <span>concierge@baskea.in</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9AA8A1]">
          <span>© 2026 Báskea Artisanal Gifting Pvt. Ltd. All Rights Reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            <span>Payments powered securely by Razorpay</span>
            <button
              onClick={() => {
                if (isOwnerAuthenticated) {
                  setActiveView('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  openOwnerLogin();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[#C5A059] font-semibold transition"
            >
              <Lock className="w-3 h-3" />
              <span>{isOwnerAuthenticated ? 'Open Owner Portal' : 'Owner Login'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}