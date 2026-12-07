import React from 'react';
import { Sparkles, X, Send, Bot } from 'lucide-react';
import { HAMPERS_CATALOG } from '../data/catalogData';
import { formatINR } from '../utils/formatters';

export default function AiConciergeChat({
  isChatOpen,
  setIsChatOpen,
  chatMessages,
  isChatLoading,
  chatEndRef,
  chatInput,
  setChatInput,
  handleSendChatMessage,
  openProductDetailPage,
  addToCart
}) {
  return (
    <div className="fixed bottom-20 left-4 sm:bottom-6 sm:left-5 z-40">
      {isChatOpen ? (
        <div className="w-[calc(100vw-2rem)] max-w-[360px] sm:w-[390px] bg-[#FAF7F2] rounded-3xl shadow-2xl border border-[#C5A059]/60 overflow-hidden flex flex-col max-h-[70vh] sm:max-h-[520px]">
          <div className="bg-[#1B3B2B] text-[#FAF7F2] px-5 py-4 flex items-center justify-between border-b border-[#C5A059]/30">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#C5A059] text-[#1B3B2B] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-serif-editorial text-lg font-bold leading-none">
                  Báskea AI Concierge
                </h4>
                <span className="text-[10px] text-[#C5A059] font-semibold flex items-center gap-1 mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online • Personal Gifting Stylist
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsChatOpen(false)}
              className="p-1.5 rounded-full hover:bg-white/15 transition"
              aria-label="Close AI Concierge"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed shadow-2xs ${
                    msg.role === 'user'
                      ? 'bg-[#1B3B2B] text-[#FAF7F2] rounded-br-sm'
                      : 'bg-white text-[#1F2421] border border-[#E5DEC9] rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.recommendedIds && msg.recommendedIds.length > 0 && (
                  <div className="mt-2 space-y-1.5 w-[88%]">
                    {msg.recommendedIds.map((recId) => {
                      const hamper = HAMPERS_CATALOG.find((h) => h.id === recId);
                      if (!hamper) return null;
                      return (
                        <div
                          key={hamper.id}
                          className="bg-white border border-[#D8CEB8] rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xs"
                        >
                          <div
                            onClick={() => {
                              openProductDetailPage(hamper);
                              setIsChatOpen(false);
                            }}
                            className="cursor-pointer min-w-0"
                          >
                            <span className="font-bold text-[#1B3B2B] block truncate hover:underline">
                              {hamper.name}
                            </span>
                            <span className="text-[11px] font-semibold text-[#8E6D2F]">
                              {formatINR(hamper.price)} • {hamper.weight}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => addToCart(hamper, 1)}
                            className="px-2.5 py-1.5 rounded-full bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] text-[10px] font-bold shrink-0 transition"
                          >
                            + Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            {isChatLoading && (
              <div className="flex items-start">
                <div className="bg-white border border-[#E5DEC9] text-[#6E7370] rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs italic">
                  Curating suggestions for you...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {chatMessages.length <= 2 && (
            <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
              {[
                'Gift under ₹2,500',
                'Wedding trousseau hamper',
                'Corporate bulk gift'
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSendChatMessage(chip)}
                  className="px-3 py-1 rounded-full bg-[#EFE8D8] hover:bg-[#E2D7BE] text-[#1B3B2B] text-[11px] font-semibold whitespace-nowrap transition"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChatMessage();
            }}
            className="p-3 bg-white border-t border-[#E5DEC9] flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about hampers, budget, delivery..."
              className="flex-1 bg-[#FAF7F2] border border-[#D8CEB8] rounded-full px-3.5 py-2 text-xs text-[#1F2421] focus:outline-none focus:border-[#1B3B2B]"
            />
            <button
              type="submit"
              disabled={isChatLoading || !chatInput.trim()}
              className="w-9 h-9 rounded-full bg-[#1B3B2B] hover:bg-[#274F3B] disabled:opacity-50 text-[#FAF7F2] flex items-center justify-center shrink-0 transition"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5 text-[#C5A059]" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setIsChatOpen(true)}
          className="group flex items-center gap-2.5 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] pl-4 pr-5 py-3 rounded-full shadow-2xl border border-[#C5A059]/60 transition"
        >
          <span className="w-8 h-8 rounded-full bg-[#C5A059] text-[#1B3B2B] flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </span>
          <div className="text-left">
            <span className="text-xs font-bold block leading-none">
              Ask AI Concierge
            </span>
            <span className="text-[10px] text-[#C5A059] block mt-0.5">
              Find your perfect hamper
            </span>
          </div>
        </button>
      )}
    </div>
  );
}