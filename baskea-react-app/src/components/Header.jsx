import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  X,
  User,
  LogOut,
  ShoppingBag,
  Sparkles,
  Package,
  Lock,
  ExternalLink,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { CATEGORIES } from '../data/catalogData';

export default function Header({
  activeView,
  setActiveView,
  isOwnerAuthenticated,
  handleOwnerLogout,
  selectedCategory,
  handleSelectCategoryTab,
  categoryCounts,
  searchQuery,
  setSearchQuery,
  customerProfile,
  accountDropdownOpen,
  setAccountDropdownOpen,
  openCustomerProfileModal,
  setMyOrdersModalOpen,
  customerOrdersCount,
  handleCustomerLogout,
  openLoginModal,
  setIsCartOpen,
  cartCount
}) {
  const categoryNavRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateCategoryScrollState = () => {
    const el = categoryNavRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateCategoryScrollState();
    const timer = setTimeout(updateCategoryScrollState, 120);
    window.addEventListener('resize', updateCategoryScrollState);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateCategoryScrollState);
    };
  }, [activeView]);

  const scrollCategoryTabs = (direction) => {
    const el = categoryNavRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 260, behavior: 'smooth' });
  };

  return (
    <>
      <div className="bg-[#1B3B2B] text-[#FAF7F2] text-xs py-2 px-4 text-center tracking-wide border-b border-[#C5A059]/30">
        {activeView === 'admin' && isOwnerAuthenticated ? (
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <span className="flex items-center gap-2 font-semibold text-[#C5A059]">
              <Lock className="w-3.5 h-3.5" />
              BÁSKEA OWNER & OPERATIONS PORTAL • RESTRICTED WORKSPACE
            </span>
            <span className="hidden sm:inline text-[11px] text-[#D8DFDB]">
              Signed in as Store Owner (admin@baskea.in)
            </span>
          </div>
        ) : (
          <>
            <span className="text-[#C5A059] font-semibold">COMPLIMENTARY SHIPPING</span> on
            orders above ₹2,499 • Handcrafted Luxury Hampers Delivered Pan-India
          </>
        )}
      </div>

      {activeView === 'admin' && isOwnerAuthenticated ? (
        <header className="sticky top-0 z-40 bg-[#152D21] text-[#FAF7F2] border-b border-[#C5A059]/40 shadow-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#C5A059] text-[#1B3B2B] flex items-center justify-center font-serif-editorial font-bold text-2xl">
                B
              </div>
              <div>
                <span className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#FAF7F2] block leading-none">
                  Báskea Owner Console
                </span>
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A059] font-semibold">
                  Order Database & Fulfillment CRM
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                onClick={() => setActiveView('storefront')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/20 text-[#FAF7F2] border border-white/20 transition"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>View Client Store</span>
              </button>
              <button
                onClick={handleOwnerLogout}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock Owner Portal</span>
              </button>
            </div>
          </div>
        </header>
      ) : (
        <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E5DEC9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4 h-16 sm:h-20">
              <button
                onClick={() => handleSelectCategoryTab('All Hampers', false)}
                className="flex flex-col items-start text-left group shrink-0"
              >
                <span className="font-serif-editorial text-2xl sm:text-3xl font-bold tracking-tight text-[#1B3B2B] group-hover:text-[#2D5A43] transition">
                  Báskea
                </span>
                <span className="text-[10px] uppercase tracking-[0.26em] text-[#8E6D2F] -mt-1 font-medium">
                  Artisanal Gifting
                </span>
              </button>

              <div className="hidden md:flex items-center bg-white border border-[#DCD2BC] rounded-full px-4 py-2 flex-1 max-w-lg shadow-2xs focus-within:border-[#1B3B2B] transition">
                <Search className="w-4 h-4 text-[#8A7142] mr-2.5 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    if (activeView !== 'storefront') setActiveView('storefront');
                    setSearchQuery(e.target.value);
                  }}
                  placeholder="Search hampers, saffron, truffles, spa, brass..."
                  className="bg-transparent text-xs sm:text-sm text-[#1F2421] placeholder-[#8E8A82] focus:outline-none w-full"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-[#78756E] hover:text-[#1B3B2B] ml-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                {customerProfile ? (
                  <div className="relative">
                    <button
                      onClick={() => setAccountDropdownOpen((prev) => !prev)}
                      className="flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-white text-[#1B3B2B] border border-[#D8CEB8] hover:border-[#1B3B2B] transition shadow-2xs"
                    >
                      <User className="w-4 h-4 text-[#8E6D2F]" />
                      <span className="hidden sm:inline max-w-[100px] truncate">
                        {customerProfile.fullName.split(' ')[0]}
                      </span>
                    </button>

                    {accountDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#E5DEC9] py-2 z-50 text-xs">
                        <div className="px-4 py-2.5 border-b border-[#EFE8D8]">
                          <span className="font-bold text-[#1B3B2B] block truncate">
                            {customerProfile.fullName}
                          </span>
                          {customerProfile.loginId && (
                            <span className="text-[11px] font-semibold text-[#8E6D2F] block truncate">
                              @{customerProfile.loginId}
                            </span>
                          )}
                          <span className="text-[11px] text-[#6E7370] block truncate">
                            {customerProfile.email}
                          </span>
                        </div>
                        <button
                          onClick={openCustomerProfileModal}
                          className="w-full text-left px-4 py-2.5 hover:bg-[#FAF7F2] text-[#1F2421] font-medium flex items-center justify-between"
                        >
                          <span>My Profile</span>
                          <User className="w-3.5 h-3.5 text-[#8E6D2F]" />
                        </button>
                        <button
                          onClick={() => {
                            setAccountDropdownOpen(false);
                            setMyOrdersModalOpen(true);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-[#FAF7F2] text-[#1F2421] font-medium flex items-center justify-between"
                        >
                          <span>My Orders</span>
                          <span className="bg-[#1B3B2B] text-[#FAF7F2] text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {customerOrdersCount}
                          </span>
                        </button>
                        <button
                          onClick={handleCustomerLogout}
                          className="w-full text-left px-4 py-2.5 hover:bg-rose-50 text-rose-700 font-semibold flex items-center gap-2 border-t border-[#EFE8D8]"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={openLoginModal}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-white text-[#1B3B2B] border border-[#D8CEB8] hover:border-[#1B3B2B] transition shadow-2xs"
                  >
                    <User className="w-4 h-4 text-[#8E6D2F]" />
                    <span className="hidden sm:inline">Login / Sign Up</span>
                  </button>
                )}

                <button
                  onClick={() => setIsCartOpen(true)}
                  className="relative flex items-center gap-2 bg-[#1B3B2B] hover:bg-[#264F3B] text-[#FAF7F2] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition shadow-sm"
                >
                  <ShoppingBag className="w-4 h-4 text-[#C5A059]" />
                  <span className="hidden sm:inline">Bag</span>
                  <span className="bg-[#C5A059] text-[#1B3B2B] text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {cartCount}
                  </span>
                </button>
              </div>
            </div>

            <div className="pb-2.5 md:hidden">
              <div className="flex items-center bg-white border border-[#DCD2BC] rounded-full px-3.5 py-2 w-full focus-within:border-[#1B3B2B]">
                <Search className="w-4 h-4 text-[#8A7142] mr-2 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    if (activeView !== 'storefront') setActiveView('storefront');
                    setSearchQuery(e.target.value);
                  }}
                  placeholder="Search hampers, saffron, truffles..."
                  className="bg-transparent text-xs text-[#1F2421] placeholder-[#8E8A82] focus:outline-none w-full"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')}>
                    <X className="w-3.5 h-3.5 text-[#78756E]" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-[#EAE2D0] bg-[#F6F1E7]/90">
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              {canScrollLeft && (
                <div className="absolute left-0 sm:left-2 lg:left-4 top-0 bottom-0 z-10 flex items-center pl-1.5 pr-4 bg-gradient-to-r from-[#F6F1E7] via-[#F6F1E7]/95 to-transparent pointer-events-none">
                  <button
                    type="button"
                    onClick={() => scrollCategoryTabs(-1)}
                    aria-label="Scroll categories left"
                    className="pointer-events-auto w-7 h-7 rounded-full bg-[#1B3B2B] hover:bg-[#274F3B] text-[#C5A059] border border-[#C5A059]/60 shadow-md flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}

              <nav
                ref={categoryNavRef}
                onScroll={updateCategoryScrollState}
                aria-label="Product Categories"
                className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar scroll-smooth"
              >
                {CATEGORIES.map((category) => {
                  const isActive =
                    activeView === 'storefront' && selectedCategory === category;
                  const count = categoryCounts[category] || 0;
                  const isBuilderTab = category === 'Make Your Own Hamper';
                  const isEmptyBoxesTab = category === 'Trunks & Baskets';

                  return (
                    <button
                      key={category}
                      onClick={() => handleSelectCategoryTab(category, true)}
                      className={`group relative flex items-center gap-1.5 px-3.5 py-3 text-xs sm:text-[13px] whitespace-nowrap transition-colors border-b-2 shrink-0 ${
                        isActive
                          ? 'border-[#C5A059] text-[#1B3B2B] font-bold bg-white/60'
                          : 'border-transparent text-[#464B48] hover:text-[#1B3B2B] hover:bg-white/40 font-medium'
                      }`}
                    >
                      {isBuilderTab && (
                        <Sparkles
                          className={`w-3.5 h-3.5 ${
                            isActive ? 'text-[#9E7B36]' : 'text-[#8A7142]'
                          }`}
                        />
                      )}
                      {isEmptyBoxesTab && (
                        <Package
                          className={`w-3.5 h-3.5 ${
                            isActive ? 'text-[#9E7B36]' : 'text-[#8A7142]'
                          }`}
                        />
                      )}
                      <span>{category}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold transition ${
                          isActive
                            ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                            : 'bg-[#E6DEC8] text-[#4E4A40] group-hover:bg-[#D8CEB8]'
                        }`}
                      >
                        {isBuilderTab ? 'Custom' : count}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {canScrollRight && (
                <div className="absolute right-0 sm:right-2 lg:right-4 top-0 bottom-0 z-10 flex items-center pr-1.5 pl-4 bg-gradient-to-l from-[#F6F1E7] via-[#F6F1E7]/95 to-transparent pointer-events-none">
                  <button
                    type="button"
                    onClick={() => scrollCategoryTabs(1)}
                    aria-label="Scroll categories right"
                    className="pointer-events-auto w-7 h-7 rounded-full bg-[#1B3B2B] hover:bg-[#274F3B] text-[#C5A059] border border-[#C5A059]/60 shadow-md flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
      )}
    </>
  );
}