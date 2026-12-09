import React, { useEffect, useRef, useState } from 'react';
import nav from '../navigation.json';

// This site lives on glp1.embracehealth.ai, so www paths ("/weight-loss")
// must point back to the main site.
const WWW = 'https://www.embracehealth.ai';
const resolve = (href: string) => (href.startsWith('/') ? WWW + href : href);

/* ------------------------------------------------------------------
   SITE HEADER — same menu as www.embracehealth.ai and the shop.
   src/navigation.json is refreshed from www.embracehealth.ai/navigation.json
   on every build (scripts/fetch-navigation.mjs); the copy in the repo is
   only a fallback. Edit the menu in the embracemarket repo, not here.

   Layout (fixed, same 120px block as before, plus the 40px strip):
     0–40px    utility bar   (How It Works · Membership & Rewards · …)
     40–120px  main bar      (logo · 7 menus · search/account/cart)
     120–160px Compare & Save strip
   A 40px spacer in the page flow makes room for the strip, so no page
   needs its own top padding changed.

   A link whose href is null has no verified destination yet: it is
   shown as plain text, not a link.

   Every menu panel is always in the HTML (hidden with CSS, not left
   out), so crawlers see every link in the prerendered page.
------------------------------------------------------------------- */

type NavLink = { label: string; href: string | null };
type NavGroup = { label: string; links: NavLink[] };
type PrimaryItem = {
  label: string;
  view_all: NavLink;
  groups: NavGroup[];
  /** Optional heading over the shopping groups (e.g. "Shop Now"). */
  shop_label?: string;
  /** Optional education column: www landing pages that explain things. */
  learn_more?: { label: string; links: NavLink[] };
};
type UtilityItem = { label: string; href: string | null; links: NavLink[] };

const PRIMARY = nav.primary as PrimaryItem[];
const UTILITY = nav.utility as UtilityItem[];
const ICONS = nav.icons;
const CAMPAIGN = nav.campaign as {
  enabled: boolean; headline: string; subhead: string; cta_label: string; cta_label_short: string; href: string | null;
};

const OPEN_DELAY = 200;  // ms before hover opens a menu (avoids accidental opens)
const CLOSE_DELAY = 150; // ms before leaving closes it

const MEMBERSHIP = UTILITY.find((u) => u.label === 'Membership & Rewards');
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A menu entry: a link when it has a destination, plain text when it doesn't. */
const MenuLink: React.FC<{ link: NavLink; className: string; onNavigate?: () => void }> = ({ link, className, onNavigate }) => {
  if (!link.href) {
    return (
      <span aria-disabled="true" title="Destination not set yet" className={`${className} !text-[#002534]/30 cursor-default`}>
        {link.label}
      </span>
    );
  }
  return (
    <a href={resolve(link.href)} onClick={onNavigate} className={className}>
      {link.label}
    </a>
  );
};

const Chevron: React.FC<{ open: boolean; size?: number }> = ({ open, size = 10 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden="true"
    className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
const AccountIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
);
const CartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z" /><path d="M9 7a3 3 0 016 0" /></svg>
);

const Header: React.FC = () => {
  // Which desktop menu is open: 'p:<label>' (primary) or 'u:<label>' (utility).
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState<string | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});

  const clearTimer = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const hoverOpen = (key: string) => {
    clearTimer();
    // Moving between menus switches at once; opening from closed waits a moment.
    if (openKey) setOpenKey(key);
    else timer.current = setTimeout(() => setOpenKey(key), OPEN_DELAY);
  };
  const hoverClose = () => {
    clearTimer();
    timer.current = setTimeout(() => setOpenKey(null), CLOSE_DELAY);
  };
  const toggle = (key: string) => { clearTimer(); setOpenKey((k) => (k === key ? null : key)); };
  const closeAll = () => { clearTimer(); setOpenKey(null); };

  // Escape closes (and returns focus to the menu's button); a click outside closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openKey) { triggers.current[openKey]?.focus(); closeAll(); }
      if (isMobileMenuOpen) setIsMobileMenuOpen(false);
    };
    const onDown = (e: MouseEvent) => {
      if (openKey && headerRef.current && !headerRef.current.contains(e.target as Node)) closeAll();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [openKey, isMobileMenuOpen]);

  useEffect(() => () => clearTimer(), []);

  const closeMobile = () => { setIsMobileMenuOpen(false); setMobileOpen(null); };

  const strip = CAMPAIGN.enabled && (
    <div className="fixed top-[120px] left-0 right-0 z-[95] h-10 bg-[#F26422] text-white">
      <div className="max-w-[1450px] mx-auto h-full px-4 md:px-12 flex items-center justify-center gap-3 md:gap-6 text-center">
        <span className="text-[11px] sm:text-[12px] md:text-sm font-bold leading-tight whitespace-nowrap">{CAMPAIGN.headline}</span>
        <span className="hidden lg:inline text-sm text-white/85">{CAMPAIGN.subhead}</span>
        {/* Full button label from sm up; the short one on phones so the strip stays one line. */}
        <MenuLink
          link={{ label: CAMPAIGN.cta_label, href: CAMPAIGN.href }}
          className="hidden sm:inline-block shrink-0 px-4 py-1 rounded-full bg-white text-[#002534] text-[11px] font-black uppercase tracking-[0.12em] whitespace-nowrap hover:bg-[#002534] hover:text-white transition-colors"
        />
        <MenuLink
          link={{ label: CAMPAIGN.cta_label_short, href: CAMPAIGN.href }}
          className="sm:hidden shrink-0 px-3 py-1 rounded-full bg-white text-[#002534] text-[10px] font-black uppercase tracking-[0.1em] whitespace-nowrap"
        />
      </div>
    </div>
  );

  return (
    <>
      <div ref={headerRef}>
        {/* 1. UTILITY BAR */}
        <div className="fixed top-0 left-0 right-0 z-[110] h-10 bg-[#002534] text-white">
          <div className="max-w-[1450px] mx-auto h-full px-6 md:px-12 flex items-center justify-center">
            {/* Mobile: one link; the rest live in the menu drawer. */}
            {MEMBERSHIP && (
              <div className="xl:hidden text-[11px] font-bold uppercase tracking-[0.15em]">
                <MenuLink link={{ label: MEMBERSHIP.label, href: MEMBERSHIP.href }} className="hover:text-[#00B6A0] transition-colors" />
              </div>
            )}

            <nav aria-label="Utility" className="hidden xl:flex items-center gap-8 h-full">
              {UTILITY.map((item) => {
                const key = `u:${item.label}`;
                const open = openKey === key;
                const id = `menu-${slug(key)}`;
                if (!item.links?.length) return (
                  <MenuLink key={key} link={{ label: item.label, href: item.href }}
                    className="text-[11px] font-bold uppercase tracking-[0.15em] hover:text-[#00B6A0] transition-colors" />
                );
                return (
                  <div key={key} className="relative h-full flex items-center"
                    onMouseEnter={() => hoverOpen(key)} onMouseLeave={hoverClose}>
                    <button
                      type="button"
                      ref={(el) => { triggers.current[key] = el; }}
                      onClick={() => toggle(key)}
                      aria-expanded={open}
                      aria-controls={id}
                      className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] hover:text-[#00B6A0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00B6A0] transition-colors"
                    >
                      {item.label}
                      <Chevron open={open} size={8} />
                    </button>
                    <div id={id}
                      className={`${open ? 'block' : 'hidden'} absolute left-1/2 -translate-x-1/2 top-full min-w-[240px] bg-white text-[#002534] rounded-b-2xl shadow-2xl border border-[#002534]/10 py-4 z-[120]`}>
                      <ul className="space-y-1">
                        {item.links.map((link) => (
                          <li key={link.label}>
                            <MenuLink link={link} onNavigate={closeAll}
                              className="block px-6 py-2 text-sm font-medium text-[#002534] hover:text-[#00B6A0] hover:bg-[#F9F7F2] transition-colors" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>
        </div>

        {/* 2. MAIN BAR */}
        <header className="fixed top-10 left-0 right-0 z-[100] bg-[#E6E7E9]/95 backdrop-blur-xl border-b border-[#002534]/5 h-20">
          <div className="max-w-[1450px] mx-auto px-4 md:px-12 flex items-center h-full gap-4">
            {/* Logo */}
            <div className="flex items-center flex-1 min-w-0">
              <a href={WWW} className="text-xl sm:text-2xl font-bold text-[#002534] flex items-center">
                <span className="text-[#00B6A0]">embrace</span>
                <span className="text-[#F26422]">health</span>
                <span className="opacity-30 font-light">.ai</span>
              </a>
            </div>

            {/* Desktop menus */}
            <nav aria-label="Main" className="hidden xl:flex shrink-0 items-center justify-center gap-4 2xl:gap-7 h-full">
              {PRIMARY.map((item) => {
                const key = `p:${item.label}`;
                const open = openKey === key;
                return (
                  <div key={key} className="h-full flex items-center"
                    onMouseEnter={() => hoverOpen(key)} onMouseLeave={hoverClose}>
                    <button
                      type="button"
                      ref={(el) => { triggers.current[key] = el; }}
                      onClick={() => toggle(key)}
                      aria-expanded={open}
                      aria-controls={`menu-${slug(key)}`}
                      className={`flex items-center gap-1.5 text-[12px] font-black uppercase tracking-[0.15em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00B6A0] ${open ? 'text-[#00B6A0]' : 'text-[#002534] hover:text-[#00B6A0]'}`}
                    >
                      {item.label}
                      <Chevron open={open} />
                    </button>
                  </div>
                );
              })}
            </nav>

            {/* Search · Account · Cart */}
            <div className="flex items-center justify-end gap-0 md:gap-2 flex-1">
              <a href={ICONS.search.href} aria-label={ICONS.search.label} className="p-2 md:p-2.5 rounded-full text-[#002534] hover:bg-white transition-colors"><SearchIcon /></a>
              <a href={ICONS.account.href} aria-label={ICONS.account.label} className="p-2 md:p-2.5 rounded-full text-[#002534] hover:bg-white transition-colors"><AccountIcon /></a>
              <a href={ICONS.cart.href} aria-label={ICONS.cart.label} className="p-2 md:p-2.5 rounded-full text-[#002534] hover:bg-white transition-colors"><CartIcon /></a>

              {/* Hamburger (below xl) */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((v) => !v)}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-menu"
                className="xl:hidden ml-1 p-2.5 md:p-3 text-[#002534] bg-white rounded-xl border border-[#002534]/10 shadow-sm"
              >
                {isMobileMenuOpen ? (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
                ) : (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
                )}
              </button>
            </div>
          </div>

          {/* Desktop mega menus — one panel per primary item, all in the HTML. */}
          {PRIMARY.map((item) => {
            const key = `p:${item.label}`;
            const open = openKey === key;
            return (
              <div key={key} id={`menu-${slug(key)}`}
                className={`${open ? 'xl:block' : ''} hidden absolute top-20 left-0 w-full bg-white border-b border-[#002534]/10 shadow-2xl`}
                onMouseEnter={() => hoverOpen(key)} onMouseLeave={hoverClose}>
                <div className="max-w-[1450px] mx-auto px-12 py-10">
                  <div className="flex gap-12">
                    <div className="flex-1 min-w-0">
                      {item.shop_label && (
                        <p className="text-[12px] font-black text-[#F26422] uppercase tracking-[0.2em] pb-3 mb-6 border-b border-[#002534]/10">{item.shop_label}</p>
                      )}
                      <div className="grid gap-10" style={{ gridTemplateColumns: `repeat(${item.groups.length}, minmax(0, 1fr))` }}>
                        {item.groups.map((group) => (
                          <div key={group.label}>
                            <p className="text-[10px] font-black text-[#002534]/40 uppercase tracking-[0.3em] mb-5">{group.label}</p>
                            <ul className="space-y-3">
                              {group.links.map((link) => (
                                <li key={link.label}>
                                  <MenuLink link={link} onNavigate={closeAll}
                                    className="block text-base font-semibold text-[#002534] hover:text-[#F26422] transition-colors" />
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                    {item.learn_more && (
                      <div className="w-[420px] shrink-0 pl-12 border-l border-[#002534]/10">
                        <p className="text-[12px] font-black text-[#00B6A0] uppercase tracking-[0.2em] pb-3 mb-6 border-b border-[#002534]/10">{item.learn_more.label}</p>
                        <ul className="grid grid-cols-2 gap-x-6 gap-y-3">
                          {item.learn_more.links.map((link) => (
                            <li key={link.label}>
                              <MenuLink link={link} onNavigate={closeAll}
                                className="block text-sm font-semibold text-[#002534] hover:text-[#00B6A0] transition-colors" />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  <div className="mt-8 pt-6 border-t border-[#002534]/10">
                    <MenuLink link={{ label: `${item.view_all.label} →`, href: item.view_all.href }} onNavigate={closeAll}
                      className="text-[11px] font-black uppercase tracking-[0.15em] text-[#00B6A0] hover:text-[#F26422] transition-colors" />
                  </div>
                </div>
              </div>
            );
          })}
        </header>

        {/* 3. COMPARE & SAVE STRIP — below the main bar on every screen size */}
        {strip}
      </div>

      {/* Spacer for the strip, so page content starts below it. */}
      {CAMPAIGN.enabled && <div aria-hidden="true" className="h-10 shrink-0" />}

      {/* MOBILE MENU (below xl) — opens under the strip so the strip stays visible */}
      <div
        id="mobile-menu"
        className={`fixed left-0 right-0 bottom-0 ${CAMPAIGN.enabled ? 'top-[160px]' : 'top-[120px]'} bg-white z-[90] xl:hidden overflow-y-auto overflow-x-hidden transition-opacity duration-300 ease-in-out ${
          isMobileMenuOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        <div className="px-4 py-4 pb-24">
          <ul>
            {PRIMARY.map((item) => {
              const key = `p:${item.label}`;
              const open = mobileOpen === key;
              return (
                <li key={key} className="border-b border-[#002534]/10">
                  <button type="button" onClick={() => setMobileOpen(open ? null : key)} aria-expanded={open}
                    className="w-full min-h-[56px] flex justify-between items-center text-left text-xl font-bold text-[#002534]">
                    {item.label}
                    <span className="text-[#00B6A0]"><Chevron open={open} size={18} /></span>
                  </button>
                  <div className={`${open ? 'block' : 'hidden'} pb-4`}>
                    {item.shop_label && (
                      <p className="text-[12px] font-black text-[#F26422] uppercase tracking-[0.2em] mb-3">{item.shop_label}</p>
                    )}
                    {item.groups.map((group) => (
                      <div key={group.label} className="mb-4">
                        <p className="text-[10px] font-black text-[#002534]/40 uppercase tracking-[0.3em] mb-1">{group.label}</p>
                        <ul>
                          {group.links.map((link) => (
                            <li key={link.label}>
                              <MenuLink link={link} onNavigate={closeMobile}
                                className="flex items-center min-h-[44px] text-base text-[#002534]" />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    {item.learn_more && (
                      <div className="mt-2 mb-4 pt-4 border-t border-[#002534]/10">
                        <p className="text-[12px] font-black text-[#00B6A0] uppercase tracking-[0.2em] mb-1">{item.learn_more.label}</p>
                        <ul>
                          {item.learn_more.links.map((link) => (
                            <li key={link.label}>
                              <MenuLink link={link} onNavigate={closeMobile}
                                className="flex items-center min-h-[44px] text-base text-[#002534]" />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <MenuLink link={{ label: `${item.view_all.label} →`, href: item.view_all.href }} onNavigate={closeMobile}
                      className="flex items-center min-h-[44px] text-[11px] font-black uppercase tracking-[0.15em] text-[#00B6A0]" />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Compare & Save shortcut */}
          {CAMPAIGN.enabled && (
            <div className="my-6 p-5 rounded-2xl bg-[#F26422]/10">
              <p className="font-bold text-[#002534]">{CAMPAIGN.headline}</p>
              <p className="text-sm text-[#002534]/70 mt-1 mb-3">{CAMPAIGN.subhead}</p>
              <MenuLink link={{ label: CAMPAIGN.cta_label, href: CAMPAIGN.href }} onNavigate={closeMobile}
                className="inline-flex items-center min-h-[44px] px-5 rounded-full bg-[#F26422] text-white text-[11px] font-black uppercase tracking-[0.12em]" />
            </div>
          )}

          {/* Utility sections */}
          <ul>
            {UTILITY.map((item) => {
              const key = `u:${item.label}`;
              const open = mobileOpen === key;
              if (!item.links?.length) return (
                <li key={key} className="border-b border-[#002534]/10">
                  <MenuLink link={{ label: item.label, href: item.href }} onNavigate={closeMobile}
                    className="w-full min-h-[48px] flex items-center text-[12px] font-black uppercase tracking-[0.15em] text-[#002534]/70" />
                </li>
              );
              return (
                <li key={key} className="border-b border-[#002534]/10">
                  <button type="button" onClick={() => setMobileOpen(open ? null : key)} aria-expanded={open}
                    className="w-full min-h-[48px] flex justify-between items-center text-left text-[12px] font-black uppercase tracking-[0.15em] text-[#002534]/70">
                    {item.label}
                    <Chevron open={open} size={12} />
                  </button>
                  <ul className={`${open ? 'block' : 'hidden'} pb-3`}>
                    {item.links.map((link) => (
                      <li key={link.label}>
                        <MenuLink link={link} onNavigate={closeMobile} className="flex items-center min-h-[44px] text-base text-[#002534]" />
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 space-y-4">
            <p className="text-[10px] font-black text-[#002534]/30 uppercase tracking-[0.3em]">Follow Us</p>
            <div className="flex space-x-8 text-[#002534]">
              <a href="https://www.facebook.com/embracehealthai/" target="_blank" rel="noopener noreferrer" className="font-bold text-sm">Facebook</a>
              <a href="https://www.tiktok.com/@embracehealthai" target="_blank" rel="noopener noreferrer" className="font-bold text-sm">TikTok</a>
              <a href="https://www.snapchat.com/@embracehealthai" target="_blank" rel="noopener noreferrer" className="font-bold text-sm">Snapchat</a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Header;
