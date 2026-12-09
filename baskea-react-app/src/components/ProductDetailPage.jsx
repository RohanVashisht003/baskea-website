import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  Award,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Sparkles,
  Check,
  Minus,
  Plus,
  ShoppingBag
} from 'lucide-react';
import {
  PRODUCT_CUSTOM_ADDONS,
  DEFAULT_GIFT_MESSAGES,
  GIFT_WRAP_OPTIONS
} from '../data/catalogData';
import { formatINR } from '../utils/formatters';

export default function ProductDetailPage({
  product,
  onBack,
  pdpQuantity,
  setPdpQuantity,
  pdpSelectedAddons,
  togglePdpAddon,
  giftMessageMode,
  setGiftMessageMode,
  selectedDefaultMessage,
  setSelectedDefaultMessage,
  giftMessage,
  setGiftMessage,
  addToCart,
  setIsCartOpen
}) {
  const [selectedWrapId, setSelectedWrapId] = useState(GIFT_WRAP_OPTIONS[0].id);
  const [excludedIndices, setExcludedIndices] = useState([]);
  const [excludeWarning, setExcludeWarning] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setSelectedWrapId(GIFT_WRAP_OPTIONS[0].id);
    setExcludedIndices([]);
    setExcludeWarning('');
    setActiveImageIdx(0);
  }, [product.id]);

  const productImages = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const activePhoto = productImages[activeImageIdx] || productImages[0] || '';
  const isOutOfStock = product.inStock === false;

  const toggleIncludedItem = (idx) => {
    setExcludeWarning('');
    setExcludedIndices((prev) => {
      if (prev.includes(idx)) {
        return prev.filter((i) => i !== idx);
      }
      if (product.contents.length - prev.length <= 1) {
        setExcludeWarning('At least 1 item must remain included in the hamper.');
        return prev;
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const isBoxOnly = Boolean(product.isBoxOnly);
  const includedCount = (product.contents || []).length - excludedIndices.length;

  const selectedWrap =
    GIFT_WRAP_OPTIONS.find((w) => w.id === selectedWrapId) || GIFT_WRAP_OPTIONS[0];

  const addonsTotal = isBoxOnly
    ? 0
    : PRODUCT_CUSTOM_ADDONS.filter((a) => pdpSelectedAddons.includes(a.id)).reduce(
        (sum, a) => sum + a.price,
        0
      );

  const unitTotal = isBoxOnly
    ? product.price
    : product.price + addonsTotal + selectedWrap.price;

  const handleAddConfiguredToBag = () => {
    const hasCustomWrap = selectedWrap.id !== GIFT_WRAP_OPTIONS[0].id;

    if (isBoxOnly) {
      addToCart(
        {
          ...product,
          customNote: 'Box / Basket Only (No products inside)'
        },
        pdpQuantity
      );
      setIsCartOpen(true);
      return;
    }

    const includedItems = product.contents.filter(
      (_, idx) => !excludedIndices.includes(idx)
    );
    const excludedItems = product.contents.filter((_, idx) =>
      excludedIndices.includes(idx)
    );
    const chosenExtras = PRODUCT_CUSTOM_ADDONS.filter((a) =>
      pdpSelectedAddons.includes(a.id)
    );
    const isCustomized =
      chosenExtras.length > 0 || hasCustomWrap || excludedItems.length > 0;

    const suffixParts = [];
    if (excludedItems.length > 0) {
      suffixParts.push(`${excludedItems.length} Excluded`);
    }
    if (chosenExtras.length > 0) {
      suffixParts.push(`+${chosenExtras.length} Add-on${chosenExtras.length > 1 ? 's' : ''}`);
    }
    if (hasCustomWrap) {
      suffixParts.push(selectedWrap.name);
    }

    const noteParts = [];
    if (excludedItems.length > 0) {
      noteParts.push(`Excluded: ${excludedItems.join(', ')}`);
    }
    if (chosenExtras.length > 0) {
      noteParts.push(`Add-ons: ${chosenExtras.map((e) => e.name).join(', ')}`);
    }
    if (hasCustomWrap) {
      noteParts.push(`Gift Wrap: ${selectedWrap.name}`);
    }

    const configuredProduct = !isCustomized
      ? product
      : {
          ...product,
          id: `${product.id}-custom-ex${excludedIndices.join('_')}-ad${pdpSelectedAddons
            .slice()
            .sort()
            .join('_')}-${selectedWrap.id}`,
          name: `${product.name} (${suffixParts.join(' • ')})`,
          price: unitTotal,
          giftWrap: selectedWrap.name,
          excludedItems,
          customNote: noteParts.join(' | '),
          contents: [
            ...includedItems,
            ...chosenExtras.map((e) => `+ Custom: ${e.name}`),
            `Gift Wrap: ${selectedWrap.name}`
          ]
        };
    addToCart(configuredProduct, pdpQuantity);
    setIsCartOpen(true);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 border-b border-[#E5DEC9]">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#1B3B2B] hover:text-[#8E6D2F] transition"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to All Curated Hampers
        </button>
        <div className="text-xs text-[#6E7370] flex items-center gap-2">
          <span>Báskea</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span>{product.category}</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-[#1B3B2B]">{product.name}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-32">
          {activePhoto ? (
            <div className="space-y-3">
              <div className="relative rounded-3xl overflow-hidden bg-[#152D21] shadow-xl border border-[#C5A059]/45 aspect-[4/3] sm:aspect-square">
                <img
                  src={activePhoto}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 top-0 p-4 flex items-center justify-between bg-gradient-to-b from-black/55 to-transparent">
                  <span className="bg-[#C5A059] text-[#1B3B2B] text-xs font-bold px-3.5 py-1 rounded-full shadow">
                    {product.badge}
                  </span>
                  {product.weight && (
                    <span className="text-xs font-semibold bg-black/55 text-white px-3 py-1 rounded-full">
                      {isBoxOnly ? `Size: ${product.weight}` : `Net Weight: ${product.weight}`}
                    </span>
                  )}
                </div>
                {isOutOfStock && (
                  <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                    <span className="bg-rose-700 text-white text-sm font-bold px-5 py-2 rounded-full shadow-lg">
                      Currently Out of Stock
                    </span>
                  </div>
                )}
              </div>

              {productImages.length > 1 && (
                <div className="grid grid-cols-4 gap-2.5">
                  {productImages.map((imgSrc, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`aspect-square rounded-2xl overflow-hidden border-2 transition ${
                        idx === activeImageIdx
                          ? 'border-[#1B3B2B] ring-2 ring-[#C5A059]/70 shadow-sm'
                          : 'border-[#E5DEC9] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgSrc}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div
              className={`relative rounded-3xl bg-gradient-to-br ${product.accentGradient} p-8 sm:p-10 text-white shadow-xl border border-[#C5A059]/40 flex flex-col justify-between min-h-[360px]`}
            >
              <div className="flex items-center justify-between">
                <span className="bg-[#C5A059] text-[#1B3B2B] text-xs font-bold px-3.5 py-1 rounded-full">
                  {product.badge}
                </span>
                <span className="text-xs font-semibold bg-black/25 px-3 py-1 rounded-full">
                  {isBoxOnly ? `Size: ${product.weight}` : `Net Weight: ${product.weight}`}
                </span>
              </div>

              <div className="my-10 flex flex-col items-center justify-center text-center">
                <div className="w-28 h-28 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center mb-4">
                  <Gift
                    className="w-16 h-16"
                    style={{ color: product.iconAccent }}
                    strokeWidth={1.3}
                  />
                </div>
                <span className="text-xs uppercase tracking-[0.25em] text-[#E2D3B3]">
                  {product.category}
                </span>
              </div>

              <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs text-white/90">
                <span>Handcrafted in New Delhi</span>
                <span>Insured Pan-India Delivery</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 bg-white p-4 rounded-2xl border border-[#E5DEC9] text-center">
            <div>
              <Gift className="w-5 h-5 text-[#9E7B36] mx-auto mb-1" />
              <span className="text-[11px] font-semibold text-[#1B3B2B] block">
                Free Gift Card
              </span>
            </div>
            <div>
              <Award className="w-5 h-5 text-[#9E7B36] mx-auto mb-1" />
              <span className="text-[11px] font-semibold text-[#1B3B2B] block">
                Artisanal Quality
              </span>
            </div>
            <div>
              <ShieldCheck className="w-5 h-5 text-[#9E7B36] mx-auto mb-1" />
              <span className="text-[11px] font-semibold text-[#1B3B2B] block">
                Safe Packaging
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8E6D2F]">
              {product.category}
            </span>
            <h1 className="font-serif-editorial text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1B3B2B] mt-1">
              {product.name}
            </h1>
            <p className="text-sm sm:text-base text-[#4A4F4C] mt-2 leading-relaxed">
              {product.description}
            </p>
          </div>

          <div className="flex flex-wrap items-baseline gap-3 pb-5 border-b border-[#E5DEC9]">
            <span className="text-3xl font-bold text-[#1B3B2B]">
              {formatINR(unitTotal)}
            </span>
            <span className="text-sm text-[#8D8980] line-through">
              MRP {formatINR(product.originalPrice)}
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              Inclusive of GST
            </span>
          </div>

          {isBoxOnly ? (
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5DEC9] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-[#1B3B2B]">
                    Box &amp; Basket Specifications
                  </h2>
                  <p className="text-xs text-[#6E7370] mt-0.5">
                    Standalone luxury box / basket — delivered without any products inside
                  </p>
                </div>
                <span className="text-[11px] font-semibold bg-[#FAF7F2] border border-[#E2DAC6] text-[#8E6D2F] px-2.5 py-1 rounded-full">
                  Box / Basket Only
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                {(product.specs || []).map((spec, idx) => (
                  <div
                    key={idx}
                    className="bg-[#FAF7F2] p-3.5 rounded-xl border border-[#EFE8D8]"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8E6D2F] block">
                      {spec.label}
                    </span>
                    <span className="font-semibold text-[#1B3B2B] block mt-0.5">
                      {spec.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5DEC9] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-[#1B3B2B]">
                      Included Items Inside Hamper ({includedCount} of {product.contents.length} Included)
                    </h2>
                    <p className="text-xs text-[#6E7370] mt-0.5">
                      Click any item to exclude or re-include it in your hamper
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {excludedIndices.length > 0 ? (
                      <>
                        <span className="text-[11px] font-semibold bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-1 rounded-full">
                          {excludedIndices.length} Excluded
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setExcludedIndices([]);
                            setExcludeWarning('');
                          }}
                          className="text-[11px] font-bold text-[#1B3B2B] hover:text-[#8E6D2F] underline"
                        >
                          Include All
                        </button>
                      </>
                    ) : (
                      <span className="text-[11px] text-[#8E6D2F] font-semibold">
                        All items included
                      </span>
                    )}
                  </div>
                </div>

                {excludeWarning && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs px-3 py-2 rounded-xl">
                    {excludeWarning}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                  {product.contents.map((item, idx) => {
                    const isExcluded = excludedIndices.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleIncludedItem(idx)}
                        className={`w-full text-left flex items-start justify-between gap-2.5 p-3 rounded-xl border transition ${
                          isExcluded
                            ? 'bg-rose-50/50 border-rose-200 text-[#8E8A82] hover:border-rose-300'
                            : 'bg-[#FAF7F2] border-[#EFE8D8] text-[#2F3632] hover:border-[#1B3B2B]'
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          {isExcluded ? (
                            <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-[#1B3B2B] shrink-0 mt-0.5" />
                          )}
                          <span className={isExcluded ? 'line-through' : ''}>{item}</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 mt-0.5 ${
                            isExcluded
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isExcluded ? 'Excluded' : 'Included'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5DEC9] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-[#1B3B2B] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
                      Customized Items to Add (Optional Add-Ons)
                    </h2>
                    <p className="text-xs text-[#6E7370] mt-0.5">
                      Select extra keepsakes or treats to pack inside this hamper
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold bg-[#FAF7F2] border border-[#E2DAC6] text-[#8E6D2F] px-2.5 py-1 rounded-full">
                    {pdpSelectedAddons.length} Selected
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {PRODUCT_CUSTOM_ADDONS.map((addon) => {
                    const isSelected = pdpSelectedAddons.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => togglePdpAddon(addon.id)}
                        className={`p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition ${
                          isSelected
                            ? 'border-[#1B3B2B] bg-[#FAF7F2]'
                            : 'border-[#E6DEC8] bg-white hover:border-[#C5A059]'
                        }`}
                      >
                        <div>
                          <span className="text-xs font-bold text-[#1B3B2B] block">
                            {addon.name}
                          </span>
                          <span className="text-[11px] text-[#6E7370] block">
                            {addon.note}
                          </span>
                          <span className="text-xs font-bold text-[#8E6D2F] mt-0.5 block">
                            + {formatINR(addon.price)}
                          </span>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                              : 'border border-[#CFC4AC]'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5DEC9] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-[#1B3B2B]">
                    Complimentary Gift Card Message
                  </h2>
                  <div className="inline-flex rounded-full bg-[#F4EFE4] p-1 border border-[#E2DAC6] text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setGiftMessageMode('default');
                        setGiftMessage(selectedDefaultMessage);
                      }}
                      className={`px-3 py-1 rounded-full transition ${
                        giftMessageMode === 'default'
                          ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                          : 'text-[#4A4F4C]'
                      }`}
                    >
                      Common Default Message
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGiftMessageMode('custom');
                        if (DEFAULT_GIFT_MESSAGES.includes(giftMessage)) {
                          setGiftMessage('');
                        }
                      }}
                      className={`px-3 py-1 rounded-full transition ${
                        giftMessageMode === 'custom'
                          ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                          : 'text-[#4A4F4C]'
                      }`}
                    >
                      Write Custom Message
                    </button>
                  </div>
                </div>

                {giftMessageMode === 'default' ? (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-[#5A5F5C]">
                      Choose a ready-to-print greeting card message:
                    </label>
                    <select
                      value={selectedDefaultMessage}
                      onChange={(e) => {
                        setSelectedDefaultMessage(e.target.value);
                        setGiftMessage(e.target.value);
                      }}
                      className="w-full bg-[#FAF7F2] border border-[#D8CEB8] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#1F2421] focus:outline-none focus:border-[#1B3B2B]"
                    >
                      {DEFAULT_GIFT_MESSAGES.map((msg, i) => (
                        <option key={i} value={msg}>
                          {msg}
                        </option>
                      ))}
                    </select>
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE8D8] text-xs italic text-[#5C4D32]">
                      Preview on Card: “{giftMessage}”
                    </div>
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Type your personalized message here... We hand-calligraph it on gold-edged ivory cardstock."
                    className="w-full text-xs sm:text-sm bg-[#FAF7F2] border border-[#D8CEB8] rounded-xl p-3.5 text-[#1F2421] focus:outline-none focus:border-[#1B3B2B]"
                  />
                )}
              </div>
            </>
          )}

          {!isBoxOnly && (
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5DEC9] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-widest text-[#1B3B2B] flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 text-[#C5A059]" />
                    Choose Gift Wrapping Style
                  </h2>
                  <p className="text-xs text-[#6E7370] mt-0.5">
                    Hand-wrapped at our New Delhi studio before dispatch
                  </p>
                </div>
                <span className="text-[11px] font-semibold bg-[#FAF7F2] border border-[#E2DAC6] text-[#8E6D2F] px-2.5 py-1 rounded-full">
                  {selectedWrap.price === 0
                    ? 'Free Wrap Selected'
                    : `+ ${formatINR(selectedWrap.price)}`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {GIFT_WRAP_OPTIONS.map((wrap) => {
                  const isSelected = selectedWrap.id === wrap.id;
                  return (
                    <button
                      key={wrap.id}
                      type="button"
                      onClick={() => setSelectedWrapId(wrap.id)}
                      className={`p-3.5 rounded-xl border text-left flex items-start justify-between gap-3 transition ${
                        isSelected
                          ? 'border-[#1B3B2B] bg-[#FAF7F2] ring-1 ring-[#1B3B2B]/20'
                          : 'border-[#E6DEC8] bg-white hover:border-[#C5A059]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg bg-gradient-to-br ${wrap.swatch} shrink-0 mt-0.5 border border-black/10 shadow-2xs`}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-[#1B3B2B]">
                              {wrap.name}
                            </span>
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#EFE9DC] text-[#8E6D2F]">
                              {wrap.tag}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#6E7370] block mt-0.5 leading-snug">
                            {wrap.note}
                          </span>
                          <span className="text-xs font-bold text-[#8E6D2F] mt-1 block">
                            {wrap.price === 0 ? 'Complimentary (₹0)' : `+ ${formatINR(wrap.price)}`}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                            : 'border border-[#CFC4AC]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl p-5 border border-[#E5DEC9] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E7370] block mb-1.5">
                {isBoxOnly ? 'Quantity' : 'Hamper Quantity'}
              </span>
              <div className="inline-flex items-center border border-[#CFC4AC] rounded-full bg-[#FAF7F2] px-2 py-1">
                <button
                  type="button"
                  onClick={() => setPdpQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 hover:text-[#1B3B2B]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-5 text-sm font-bold text-[#1B3B2B]">
                  {pdpQuantity}
                </span>
                <button
                  type="button"
                  onClick={() => setPdpQuantity((q) => q + 1)}
                  className="p-2 hover:text-[#1B3B2B]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 sm:justify-end gap-3">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddConfiguredToBag}
                className="flex-1 sm:flex-initial bg-[#1B3B2B] hover:bg-[#274F3B] disabled:bg-[#8E9692] disabled:cursor-not-allowed text-[#FAF7F2] font-bold px-7 py-3.5 rounded-full text-xs sm:text-sm transition shadow-md flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4 text-[#C5A059]" />
                {isOutOfStock
                  ? 'Currently Out of Stock'
                  : `Add ${pdpQuantity} to Bag • ${formatINR(unitTotal * pdpQuantity)}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}