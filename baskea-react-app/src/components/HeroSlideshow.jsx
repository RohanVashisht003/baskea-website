import React from 'react';
import {
  Sparkles,
  ArrowRight,
  Gift,
  Truck,
  ShieldCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { HERO_SLIDES, HAMPERS_CATALOG } from '../data/catalogData';
import { formatINR } from '../utils/formatters';

export default function HeroSlideshow({
  currentSlide,
  setCurrentSlide,
  setIsSlidePaused,
  triggerHoverSlide,
  handleSelectCategoryTab,
  openProductDetailPage,
  hampersCatalog = HAMPERS_CATALOG
}) {
  const activeCatalog = hampersCatalog.length > 0 ? hampersCatalog : HAMPERS_CATALOG;
  return (
    <section
      onMouseEnter={() => setIsSlidePaused(true)}
      onMouseLeave={() => setIsSlidePaused(false)}
      className="relative overflow-hidden border-b border-[#E5DEC9] bg-gradient-to-br from-[#F4EFE4] via-[#FAF7F2] to-[#EFE8D8]"
    >
      <div
        onMouseEnter={() =>
          triggerHoverSlide(
            (currentSlide - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
          )
        }
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 left-0 w-14 z-20 cursor-w-resize"
        title="Hover left edge for previous slide"
      />
      <div
        onMouseEnter={() =>
          triggerHoverSlide((currentSlide + 1) % HERO_SLIDES.length)
        }
        aria-hidden="true"
        className="hidden lg:block absolute inset-y-0 right-0 w-14 z-20 cursor-e-resize"
        title="Hover right edge for next slide"
      />

      {HERO_SLIDES.map((slide, index) => {
        const isCurrent = index === currentSlide;
        const featuredHamper = activeCatalog[index % activeCatalog.length];
        const coverPhoto = featuredHamper?.images?.[0];

        return (
          <div
            key={slide.id}
            className={`transition-opacity duration-700 ${
              isCurrent
                ? 'opacity-100 relative z-10'
                : 'opacity-0 pointer-events-none absolute inset-0 z-0'
            }`}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-18">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1B3B2B]/10 text-[#1B3B2B] text-xs font-semibold tracking-wider uppercase">
                    <Sparkles className="w-3.5 h-3.5 text-[#9E7B36]" />
                    {slide.eyebrow}
                  </div>

                  <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-bold text-[#1B3B2B] leading-[1.1]">
                    {slide.title}{' '}
                    <span className="italic font-normal text-[#8E6D2F]">
                      {slide.highlight}
                    </span>{' '}
                    {slide.titleEnd}
                  </h1>

                  <p className="text-sm sm:text-base lg:text-lg text-[#4A4F4C] max-w-2xl leading-relaxed">
                    {slide.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 pt-1">
                    <button
                      onClick={() =>
                        handleSelectCategoryTab(slide.targetCategory, true)
                      }
                      className="inline-flex items-center gap-2 bg-[#1B3B2B] hover:bg-[#274F3B] text-[#FAF7F2] px-6 sm:px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold transition shadow-md"
                    >
                      {slide.primaryCta}
                      <ArrowRight className="w-4 h-4 text-[#C5A059]" />
                    </button>
                    <button
                      onClick={() =>
                        handleSelectCategoryTab(slide.secondaryCategory, true)
                      }
                      className="inline-flex items-center gap-2 bg-white hover:bg-[#F3EDE0] text-[#1B3B2B] border border-[#CFC4AC] px-6 sm:px-7 py-3.5 rounded-full text-xs sm:text-sm font-semibold transition"
                    >
                      {slide.secondaryCta}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#E2DAC6] max-w-xl">
                    <div className="flex items-center gap-2">
                      <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-[#9E7B36] shrink-0" />
                      <span className="text-[11px] sm:text-xs font-medium text-[#3B403D]">
                        Free Handwritten Note
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#9E7B36] shrink-0" />
                      <span className="text-[11px] sm:text-xs font-medium text-[#3B403D]">
                        Pan-India Express Delivery
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#9E7B36] shrink-0" />
                      <span className="text-[11px] sm:text-xs font-medium text-[#3B403D]">
                        Razorpay 100% Secure
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div
                    className={`relative overflow-hidden bg-gradient-to-br ${slide.gradient} rounded-3xl p-6 sm:p-8 text-[#FAF7F2] shadow-2xl border border-[#C5A059]/45`}
                  >
                    <div
                      key={currentSlide}
                      className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(197,160,89,0.22),transparent_65%)] animate-ken-burns pointer-events-none"
                    />
                    <div className="relative z-10">
                      <div className="flex items-center justify-between border-b border-white/15 pb-3.5 mb-4">
                        <span className="text-xs uppercase tracking-[0.2em] text-[#C5A059] font-semibold">
                          Slide 0{index + 1} / 0{HERO_SLIDES.length}
                        </span>
                        <span className="bg-[#C5A059] text-[#1B3B2B] text-xs font-bold px-3 py-1 rounded-full">
                          {slide.badge}
                        </span>
                      </div>

                      {coverPhoto ? (
                        <div className="my-3 rounded-2xl overflow-hidden border border-white/15 h-44 bg-black/25">
                          <img
                            src={coverPhoto}
                            alt={featuredHamper.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="my-3 bg-white/5 rounded-2xl p-5 flex flex-col items-center justify-center border border-white/10">
                          <svg viewBox="0 0 240 120" className="w-full max-w-[210px] h-auto" fill="none">
                            <rect x="25" y="28" width="190" height="78" rx="10" fill="#1B3B2B" fillOpacity="0.65" stroke="#C5A059" strokeWidth="2.5" />
                            <path d="M25 52H215" stroke="#C5A059" strokeWidth="2" />
                            <rect x="62" y="28" width="14" height="78" fill="#C5A059" fillOpacity="0.85" />
                            <rect x="164" y="28" width="14" height="78" fill="#C5A059" fillOpacity="0.85" />
                            <rect x="108" y="45" width="24" height="16" rx="3" fill="#FAF7F2" stroke="#C5A059" strokeWidth="2" />
                            <path d="M95 28C95 16 145 16 145 28" stroke="#C5A059" strokeWidth="3" strokeLinecap="round" />
                            <circle cx="120" cy="53" r="2.5" fill="#1B3B2B" />
                          </svg>
                          <span className="text-[11px] uppercase tracking-widest text-[#E2D3B3] mt-2">
                            Handcrafted Keepsake Trunk
                          </span>
                        </div>
                      )}

                      <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-white">
                        {featuredHamper.name}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#E3EAE6] mt-1 leading-relaxed">
                        {featuredHamper.tagline}
                      </p>

                      <div className="flex items-center justify-between mt-5 pt-4 border-t border-white/15">
                        <div>
                          <span className="text-xs text-[#C5A059] block">
                            Curated Price
                          </span>
                          <span className="text-2xl font-bold text-white">
                            {formatINR(featuredHamper.price)}
                          </span>
                        </div>
                        <button
                          onClick={() => openProductDetailPage(featuredHamper)}
                          className="bg-[#C5A059] hover:bg-[#D4B06A] text-[#1B3B2B] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full transition shadow-lg"
                        >
                          + Add to Bag
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              aria-label={`Go to slide ${idx + 1}`}
              onMouseEnter={() => setCurrentSlide(idx)}
              onClick={() => setCurrentSlide(idx)}
              className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === currentSlide
                  ? 'w-9 bg-[#1B3B2B]'
                  : 'w-2.5 bg-[#CFC4AC] hover:bg-[#9E7B36]'
              }`}
            />
          ))}
          <span className="ml-2 text-xs font-semibold text-[#5A5F5C]">
            0{currentSlide + 1} / 0{HERO_SLIDES.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            aria-label="Previous slide"
            onMouseEnter={() =>
              triggerHoverSlide(
                (currentSlide - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
              )
            }
            onClick={() =>
              setCurrentSlide(
                (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
              )
            }
            className="w-9 h-9 rounded-full bg-white/90 hover:bg-[#1B3B2B] text-[#1B3B2B] hover:text-[#FAF7F2] border border-[#D4C9B2] flex items-center justify-center transition shadow-2xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            aria-label="Next slide"
            onMouseEnter={() =>
              triggerHoverSlide((currentSlide + 1) % HERO_SLIDES.length)
            }
            onClick={() =>
              setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)
            }
            className="w-9 h-9 rounded-full bg-white/90 hover:bg-[#1B3B2B] text-[#1B3B2B] hover:text-[#FAF7F2] border border-[#D4C9B2] flex items-center justify-center transition shadow-2xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}