import React from 'react';
import { Sparkles } from 'lucide-react';

export default function OpeningCurtain({ curtainOpen, curtainPulling, onReveal }) {
  if (curtainOpen) return null;

  return (
    <div
      onMouseMove={onReveal}
      onClick={onReveal}
      onTouchStart={onReveal}
      className={`fixed inset-0 z-[100] bg-gradient-to-b from-[#13291E] via-[#1B3B2B] to-[#152E22] text-[#FAF7F2] flex flex-col items-center justify-between overflow-hidden cursor-pointer select-none transition-transform duration-[1350ms] ease-[cubic-bezier(0.76,0,0.24,1)] border-b-4 border-[#C5A059] shadow-[0_25px_70px_rgba(0,0,0,0.65)] ${
        curtainPulling ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 pointer-events-none bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0.45)_0px,rgba(255,255,255,0.06)_36px,rgba(0,0,0,0.45)_72px)]"
      />
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 pt-2 flex justify-between items-start">
        <div className="hidden sm:flex items-center gap-2 pt-4 text-xs uppercase tracking-[0.26em] text-[#C5A059]/90 font-semibold">
          <Sparkles className="w-4 h-4" />
          <span>Handcrafted in India</span>
        </div>
        <div className="ml-auto relative w-64 sm:w-80 h-60 sm:h-68 flex justify-end">
          <svg viewBox="0 0 320 270" className="w-full h-full overflow-visible drop-shadow-xl" fill="none">
            <path d="M325 18 C255 24, 185 44, 95 36 C65 33, 42 26, 24 18" stroke="#5C3D28" strokeWidth="16" strokeLinecap="round" />
            <path d="M235 28 C205 52, 175 64, 145 68" stroke="#4A301F" strokeWidth="9" strokeLinecap="round" />
            <ellipse cx="45" cy="18" rx="18" ry="8" transform="rotate(-22 45 18)" fill="#3E7A56" />
            <ellipse cx="82" cy="24" rx="20" ry="9" transform="rotate(14 82 24)" fill="#2E6142" />
            <ellipse cx="145" cy="68" rx="19" ry="8" transform="rotate(-15 145 68)" fill="#4B8B64" />
            <ellipse cx="265" cy="14" rx="22" ry="9" transform="rotate(-12 265 14)" fill="#3E7A56" />
            <path d="M118 36 Q110 110 118 175 T118 268" stroke="#68A357" strokeWidth="5" strokeLinecap="round" />
            <path d="M115 74 C100 68, 96 80, 114 82" fill="#7BB868" />
            <path d="M119 102 C134 96, 138 108, 120 110" fill="#5B944B" />
            <path d="M116 205 C100 198, 96 210, 115 213" fill="#7BB868" />
            <path d="M120 232 C136 226, 140 238, 121 240" fill="#5B944B" />
            <g className={curtainPulling ? 'animate-monkey-pull' : 'transition-transform duration-300'}>
              <path d="M148 162 C178 166, 188 140, 172 130 C162 124, 156 135, 165 140" stroke="#7C4D2B" strokeWidth="6" strokeLinecap="round" />
              <ellipse cx="136" cy="154" rx="20" ry="24" fill="#8B5732" />
              <ellipse cx="133" cy="156" rx="12" ry="16" fill="#E8C39E" />
              <path d="M126 172 Q114 180 118 190" stroke="#7C4D2B" strokeWidth="7" strokeLinecap="round" />
              <circle cx="114" cy="116" r="9" fill="#8B5732" />
              <circle cx="114" cy="116" r="5" fill="#E8C39E" />
              <circle cx="156" cy="116" r="9" fill="#8B5732" />
              <circle cx="156" cy="116" r="5" fill="#E8C39E" />
              <circle cx="135" cy="118" r="21" fill="#8B5732" />
              <ellipse cx="135" cy="122" rx="15" ry="13" fill="#F2D2B1" />
              <circle cx="129" cy="116" r="2.6" fill="#1F2421" />
              <circle cx="141" cy="116" r="2.6" fill="#1F2421" />
              <circle cx="128" cy="115" r="0.9" fill="#FFFFFF" />
              <circle cx="140" cy="115" r="0.9" fill="#FFFFFF" />
              <circle cx="124" cy="122" r="2.5" fill="#E5989B" opacity="0.7" />
              <circle cx="146" cy="122" r="2.5" fill="#E5989B" opacity="0.7" />
              <path d="M130 125 Q135 130 140 125" stroke="#5C3820" strokeWidth="2" strokeLinecap="round" />
              <path d="M122 138 Q106 122 117 98" stroke="#7C4D2B" strokeWidth="7.5" strokeLinecap="round" />
              <path d="M144 138 Q128 128 118 118" stroke="#8B5732" strokeWidth="7.5" strokeLinecap="round" />
              <circle cx="117" cy="98" r="4.5" fill="#F2D2B1" />
              <circle cx="118" cy="118" r="4.5" fill="#F2D2B1" />
            </g>
          </svg>
        </div>
      </div>
      <div className="relative z-10 text-center px-6 -mt-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#C5A059]/40 text-[#C5A059] text-xs font-semibold uppercase tracking-[0.28em] mb-4">
          Artisanal Luxury Gifting
        </div>
        <h1 className="font-serif-editorial text-6xl sm:text-7xl md:text-8xl font-bold tracking-tight text-[#FAF7F2] drop-shadow-lg">
          Báskea
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#D8E2DC] max-w-md mx-auto font-normal">
          Curated Keepsake Trunks, Kashmiri Saffron &amp; Bespoke Celebration Hampers
        </p>
      </div>
      <div className="relative z-10 w-full pb-8 pt-4 text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#C5A059]/15 border border-[#C5A059]/50 text-[#F3DFB9] text-xs font-semibold tracking-wider animate-pulse">
          <span>Move cursor anywhere to hoist the curtain</span>
        </div>
        <div className="w-full h-2 bg-[repeating-linear-gradient(90deg,#C5A059_0px,#C5A059_6px,transparent_6px,transparent_12px)] opacity-75" />
      </div>
    </div>
  );
}