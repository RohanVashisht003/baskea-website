import React from 'react';
import { Layers, Check, ShoppingBag } from 'lucide-react';
import { CUSTOM_BOX_BASES, CUSTOM_ADDON_ITEMS } from '../data/catalogData';
import { formatINR } from '../utils/formatters';

export default function CustomHamperBuilder({
  selectedCustomBox,
  setSelectedCustomBox,
  selectedCustomAddons,
  toggleCustomAddon,
  customHamperTitle,
  setCustomHamperTitle,
  customHamperTotal,
  handleAddCustomHamperToCart
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white rounded-3xl border border-[#E5DEC9] p-6 sm:p-8 shadow-sm">
      <div className="lg:col-span-7 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#9E7B36]">
            Step 1 • Choose Keepsake Packaging
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            {CUSTOM_BOX_BASES.map((box) => {
              const active = selectedCustomBox.id === box.id;
              return (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => setSelectedCustomBox(box)}
                  className={`p-3.5 rounded-2xl border-2 text-left transition ${
                    active
                      ? 'border-[#1B3B2B] bg-[#FAF7F2]'
                      : 'border-[#E6DEC8] bg-white hover:border-[#C5A059]'
                  }`}
                >
                  <Layers className="w-5 h-5 text-[#9E7B36] mb-2" />
                  <span className="text-xs font-bold text-[#1B3B2B] block leading-snug">
                    {box.name}
                  </span>
                  <span className="text-xs font-semibold text-[#8E6D2F] mt-1 block">
                    {formatINR(box.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#9E7B36]">
            Step 2 • Select Artisanal Delicacies & Keepsakes (
            {selectedCustomAddons.length} Selected)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            {CUSTOM_ADDON_ITEMS.map((addon) => {
              const checked = selectedCustomAddons.includes(addon.id);
              return (
                <button
                  key={addon.id}
                  type="button"
                  onClick={() => toggleCustomAddon(addon.id)}
                  className={`p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition ${
                    checked
                      ? 'border-[#1B3B2B] bg-[#1B3B2B]/5'
                      : 'border-[#E6DEC8] bg-white hover:border-[#C5A059]'
                  }`}
                >
                  <div>
                    <span className="text-xs font-semibold text-[#1F2421] block">
                      {addon.name}
                    </span>
                    <span className="text-xs font-bold text-[#8E6D2F]">
                      + {formatINR(addon.price)}
                    </span>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                        : 'border border-[#CFC4AC]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-[#FAF7F2] rounded-2xl border border-[#E2DAC6] p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <span className="inline-block bg-[#1B3B2B] text-[#C5A059] text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Bespoke Studio Preview
          </span>
          <div>
            <label className="block text-xs font-semibold text-[#3B403D] mb-1">
              Name Your Custom Hamper
            </label>
            <input
              type="text"
              value={customHamperTitle}
              onChange={(e) => setCustomHamperTitle(e.target.value)}
              className="w-full bg-white border border-[#D8CEB8] rounded-xl px-3.5 py-2 text-sm font-semibold text-[#1B3B2B] focus:outline-none focus:border-[#1B3B2B]"
            />
          </div>

          <div className="space-y-2 text-xs border-t border-[#E5DEC9] pt-3">
            <div className="flex justify-between font-semibold text-[#1B3B2B]">
              <span>{selectedCustomBox.name}</span>
              <span>{formatINR(selectedCustomBox.price)}</span>
            </div>
            {CUSTOM_ADDON_ITEMS.filter((a) =>
              selectedCustomAddons.includes(a.id)
            ).map((item) => (
              <div
                key={item.id}
                className="flex justify-between text-[#4A4F4C]"
              >
                <span>• {item.name}</span>
                <span>{formatINR(item.price)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E2DAC6] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5A5F5C]">
              Custom Hamper Total
            </span>
            <span className="text-2xl font-bold text-[#1B3B2B]">
              {formatINR(customHamperTotal)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleAddCustomHamperToCart}
            className="w-full bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] font-bold py-3.5 rounded-full text-sm transition shadow-md flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4 text-[#C5A059]" />
            Add Custom Hamper to Bag
          </button>
        </div>
      </div>
    </div>
  );
}