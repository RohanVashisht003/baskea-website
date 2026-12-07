import React from 'react';
import { X, Package, CheckCircle2 } from 'lucide-react';
import { formatINR } from '../utils/formatters';
import LocationPickerBar from './LocationPickerBar';

export default function CheckoutModal({
  isOpen,
  onClose,
  apiUrl,
  onSubmit,
  formError,
  customerForm,
  setCustomerForm,
  hasSavedProfileAddress,
  cart,
  giftMessage,
  giftMessageMode,
  cartSubtotal,
  shippingFee,
  orderTotal,
  isSubmittingOrder
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FAF7F2] rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#C5A059]/40 my-8">
        <div className="bg-[#1B3B2B] text-[#FAF7F2] px-6 py-5 flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#C5A059] font-semibold">
              Báskea Express Checkout
            </span>
            <h3 className="font-serif-editorial text-2xl font-bold">
              Recipient Details & Payment
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={onSubmit}
          className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 max-h-[82vh] overflow-y-auto"
        >
          <div className="lg:col-span-7 space-y-4">
            {formError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-4 py-3 rounded-xl">
                {formError}
              </div>
            )}

            {hasSavedProfileAddress && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium px-3.5 py-2.5 rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Delivery details auto-filled from your saved Profile (you can
                  edit them for this order if needed).
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerForm.fullName}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, fullName: e.target.value })
                  }
                  placeholder="e.g., Aarav Sharma"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  Mobile Number (10-digit) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={customerForm.phone}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, phone: e.target.value })
                  }
                  placeholder="9811472910"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Email Address (for Invoice & Tracking) *
              </label>
              <input
                type="email"
                required
                value={customerForm.email}
                onChange={(e) =>
                  setCustomerForm({ ...customerForm, email: e.target.value })
                }
                placeholder="aarav@example.com"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#2F3632]">
                Complete Delivery Address *
              </label>

              <LocationPickerBar
                apiUrl={apiUrl}
                liveLocation={customerForm.liveLocation}
                onLocationResolved={(result) =>
                  setCustomerForm((prev) => ({
                    ...prev,
                    address: result.address || prev.address,
                    landmark: result.landmark || prev.landmark,
                    city: result.city || prev.city,
                    pincode: result.pincode || prev.pincode,
                    liveLocation: result.liveLocation || prev.liveLocation
                  }))
                }
                onClearPin={() =>
                  setCustomerForm((prev) => ({ ...prev, liveLocation: null }))
                }
              />

              <input
                type="text"
                required
                value={customerForm.address}
                onChange={(e) =>
                  setCustomerForm({ ...customerForm, address: e.target.value })
                }
                placeholder="House/Flat No., Building, Street, Locality"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                Landmark (Optional)
              </label>
              <input
                type="text"
                value={customerForm.landmark || ''}
                onChange={(e) =>
                  setCustomerForm({ ...customerForm, landmark: e.target.value })
                }
                placeholder="e.g., Near Metro Station, Opposite Park or Mall"
                className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={customerForm.city}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, city: e.target.value })
                  }
                  placeholder="New Delhi / Mumbai"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F3632] mb-1">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={customerForm.pincode}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, pincode: e.target.value })
                  }
                  placeholder="110020"
                  className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1B3B2B]"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B3B2B]">
                Select Payment Method
              </label>

              <div
                onClick={() =>
                  setCustomerForm({ ...customerForm, paymentMethod: 'RAZORPAY' })
                }
                className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-center justify-between ${
                  customerForm.paymentMethod === 'RAZORPAY'
                    ? 'bg-white border-[#1B3B2B] shadow-sm'
                    : 'bg-white/60 border-[#E2DAC6]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#072654] text-white flex items-center justify-center font-bold text-xs">
                    RZP
                  </div>
                  <div>
                    <span className="text-sm font-bold text-[#1B3B2B] block">
                      Razorpay Secure Checkout
                    </span>
                    <span className="text-[11px] text-[#5A5F5C]">
                      UPI (GPay/PhonePe), Credit/Debit Cards, NetBanking
                    </span>
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    customerForm.paymentMethod === 'RAZORPAY'
                      ? 'border-[#1B3B2B]'
                      : 'border-gray-300'
                  }`}
                >
                  {customerForm.paymentMethod === 'RAZORPAY' && (
                    <div className="w-2.5 h-2.5 rounded-full bg-[#1B3B2B]" />
                  )}
                </div>
              </div>

              <div
                onClick={() =>
                  setCustomerForm({ ...customerForm, paymentMethod: 'COD' })
                }
                className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-center justify-between ${
                  customerForm.paymentMethod === 'COD'
                    ? 'bg-white border-[#1B3B2B] shadow-sm'
                    : 'bg-white/60 border-[#E2DAC6]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#EFE8D8] text-[#1B3B2B] flex items-center justify-center">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-[#1B3B2B] block">
                      Cash / UPI on Delivery
                    </span>
                    <span className="text-[11px] text-[#5A5F5C]">
                      Pay upon doorstep delivery (Order logged immediately)
                    </span>
                  </div>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    customerForm.paymentMethod === 'COD'
                      ? 'border-[#1B3B2B]'
                      : 'border-gray-300'
                  }`}
                >
                  {customerForm.paymentMethod === 'COD' && (
                    <div className="w-2.5 h-2.5 rounded-full bg-[#1B3B2B]" />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E5DEC9] flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h4 className="font-serif-editorial text-xl font-bold text-[#1B3B2B] border-b border-[#EFE8D8] pb-2">
                Order Summary
              </h4>
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex justify-between text-xs text-[#2F3632]"
                  >
                    <span className="pr-2">
                      {quantity}× {product.name}
                    </span>
                    <span className="font-semibold shrink-0">
                      {formatINR(product.price * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {giftMessage && (
                <div className="bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E5DEC9] text-[11px] text-[#5C4D32]">
                  <span className="font-bold block not-italic text-[#1B3B2B]">
                    Gift Note Included (
                    {giftMessageMode === 'default' ? 'Default Greeting' : 'Custom Note'}
                    ):
                  </span>
                  “{giftMessage}”
                </div>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#EFE8D8] text-xs">
              <div className="flex justify-between text-[#5A5F5C]">
                <span>Hampers Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5A5F5C]">
                <span>Shipping</span>
                <span className="text-emerald-700 font-semibold">
                  {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#1B3B2B] pt-2 border-t border-[#EFE8D8]">
                <span>Grand Total</span>
                <span>{formatINR(orderTotal)}</span>
              </div>

              <button
                type="submit"
                disabled={isSubmittingOrder}
                className="w-full mt-3 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md"
              >
                {isSubmittingOrder
                  ? 'Preparing Order Database...'
                  : customerForm.paymentMethod === 'RAZORPAY'
                  ? `Pay ${formatINR(orderTotal)} via Razorpay`
                  : `Place COD Order (${formatINR(orderTotal)})`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}