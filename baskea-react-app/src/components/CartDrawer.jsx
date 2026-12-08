import React from 'react';
import {
  ShoppingBag,
  X,
  CheckCircle2,
  Minus,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { DEFAULT_GIFT_MESSAGES } from '../data/catalogData';
import { formatINR } from '../utils/formatters';

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  cartCount,
  cartSubtotal,
  freeShippingThreshold,
  shippingFee,
  orderTotal,
  amountToFreeShipping,
  updateCartQty,
  removeFromCart,
  giftMessageMode,
  setGiftMessageMode,
  selectedDefaultMessage,
  setSelectedDefaultMessage,
  giftMessage,
  setGiftMessage,
  isCustomerLoggedIn,
  onProceedCheckout
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end">
      <div className="bg-[#FAF7F2] w-full max-w-md h-full flex flex-col justify-between shadow-2xl border-l border-[#E2DAC6]">
        <div className="p-6 bg-[#1B3B2B] text-[#FAF7F2] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C5A059]" />
            <h3 className="font-serif-editorial text-2xl font-bold">
              Your Gift Bag ({cartCount})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#F2ECE0] px-6 py-3 border-b border-[#E2DAC6]">
          {amountToFreeShipping > 0 ? (
            <p className="text-xs text-[#2F3632] font-medium">
              Add{' '}
              <span className="font-bold text-[#1B3B2B]">
                {formatINR(amountToFreeShipping)}
              </span>{' '}
              more to unlock{' '}
              <span className="font-bold text-[#8E6D2F]">
                Complimentary Pan-India Shipping
              </span>
            </p>
          ) : (
            <p className="text-xs text-emerald-800 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              You’ve unlocked Complimentary Insured Shipping!
            </p>
          )}
          <div className="w-full h-1.5 bg-[#DFD6C3] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#1B3B2B] transition-all duration-300"
              style={{
                width: `${Math.min(100, (cartSubtotal / freeShippingThreshold) * 100)}%`
              }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <ShoppingBag className="w-12 h-12 text-[#C5A059] mx-auto opacity-80" />
              <h4 className="font-serif-editorial text-2xl font-bold text-[#1B3B2B]">
                Your Gift Bag is Empty
              </h4>
              <p className="text-xs text-[#6E7370]">
                Explore our handcrafted hampers to curate an unforgettable gift.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3.5">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="bg-white p-4 rounded-2xl border border-[#E5DEC9] flex items-start justify-between gap-3 shadow-2xs"
                  >
                    <div className="space-y-1">
                      <h4 className="font-serif-editorial text-lg font-bold text-[#1B3B2B] leading-tight">
                        {product.name}
                      </h4>
                      <span className="text-xs font-semibold text-[#8E6D2F] block">
                        {formatINR(product.price)} each
                      </span>
                      {product.customNote && (
                        <p className="text-[11px] text-[#5A5F5C] leading-snug pt-0.5">
                          {product.customNote}
                        </p>
                      )}
                      <div className="flex items-center gap-2 pt-2">
                        <div className="inline-flex items-center border border-[#D8CEB8] rounded-full bg-[#FAF7F2]">
                          <button
                            onClick={() => updateCartQty(product.id, -1)}
                            className="p-1.5 hover:text-[#1B3B2B]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 text-xs font-bold">{quantity}</span>
                          <button
                            onClick={() => updateCartQty(product.id, 1)}
                            className="p-1.5 hover:text-[#1B3B2B]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(product.id)}
                          className="text-xs text-rose-600 hover:text-rose-800 p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-right font-bold text-sm text-[#1B3B2B]">
                      {formatINR(product.price * quantity)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white p-4 rounded-2xl border border-[#E5DEC9] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1B3B2B]">
                    <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
                    Gift Card Message
                  </label>
                  <div className="inline-flex rounded-full bg-[#F4EFE4] p-0.5 border border-[#E2DAC6] text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setGiftMessageMode('default');
                        setGiftMessage(selectedDefaultMessage);
                      }}
                      className={`px-2.5 py-0.5 rounded-full transition ${
                        giftMessageMode === 'default'
                          ? 'bg-[#1B3B2B] text-white'
                          : 'text-[#4A4F4C]'
                      }`}
                    >
                      Default
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGiftMessageMode('custom');
                        if (DEFAULT_GIFT_MESSAGES.includes(giftMessage)) {
                          setGiftMessage('');
                        }
                      }}
                      className={`px-2.5 py-0.5 rounded-full transition ${
                        giftMessageMode === 'custom'
                          ? 'bg-[#1B3B2B] text-white'
                          : 'text-[#4A4F4C]'
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                </div>

                {giftMessageMode === 'default' ? (
                  <div className="space-y-1.5">
                    <select
                      value={selectedDefaultMessage}
                      onChange={(e) => {
                        setSelectedDefaultMessage(e.target.value);
                        setGiftMessage(e.target.value);
                      }}
                      className="w-full text-xs bg-[#FAF7F2] border border-[#DFD6C3] rounded-xl p-2.5 text-[#1F2421] focus:outline-none focus:border-[#1B3B2B]"
                    >
                      {DEFAULT_GIFT_MESSAGES.map((msg, idx) => (
                        <option key={idx} value={msg}>
                          {msg}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] italic text-[#5C4D32] px-1">
                      “{giftMessage}”
                    </p>
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Write your personalized message here... (We hand-calligraph it on gold-edged ivory cardstock)"
                    className="w-full text-xs bg-[#FAF7F2] border border-[#DFD6C3] rounded-xl p-3 text-[#1F2421] focus:outline-none focus:border-[#1B3B2B]"
                  />
                )}
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E2DAC6] space-y-3">
            <div className="flex justify-between text-xs text-[#5A5F5C]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#1F2421]">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-[#5A5F5C]">
              <span>Insured Delivery</span>
              <span className="font-semibold text-emerald-700">
                {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#1B3B2B] pt-2 border-t border-[#EFE8D8]">
              <span>Bag Total</span>
              <span>{formatINR(orderTotal)}</span>
            </div>

            <button
              onClick={onProceedCheckout}
              className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] font-semibold py-3.5 rounded-full text-sm transition shadow-lg flex items-center justify-center gap-2"
            >
              {isCustomerLoggedIn ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              <ArrowRight className="w-4 h-4 text-[#C5A059]" />
            </button>
            {!isCustomerLoggedIn && (
              <p className="text-[11px] text-center text-[#6E7370]">
                Account login is required before placing an order.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}