import { useEffect, useRef, useState } from 'react';
import { ChevronDown, KeyRound, Menu, X } from 'lucide-react';
import { ORG } from '../seo/site';
import type { Translation } from '../i18n/translations';
import type { Lang } from '../i18n/translations';

interface HeaderProps {
  t: Translation;
  lang: Lang;
  otherLang: Lang;
  swapLangUrl: string;
  /**
   * Subpages sit on cream backgrounds where the transparent-at-top header
   * is illegible — they pass solid to keep the dark green bar always on.
   * The homepage keeps the transparent-over-hero treatment (default).
   */
  solid?: boolean;
  /**
   * True only on / and /en. Off the homepage, section anchors must point
   * back to the homepage document (e.g. /#contacto instead of #contacto).
   */
  isHome?: boolean;
}

interface NavLink {
  id: string;
  key?: keyof Translation['nav'];
  label?: string;
  href?: string;
  external?: boolean;
  /** Extra rel tokens on top of noopener noreferrer (e.g. nofollow). */
  rel?: string;
  /** Accessible name when the visible label alone is ambiguous. */
  ariaLabel?: string;
  /** Rendered as a keyline pill with a key icon (the owners' login). */
  pill?: boolean;
  children?: Array<{ label: string; href: string; external?: boolean }>;
}

// Route the CTAs to the qualified form inside the site (#contacto) so
// budget + investment horizon get captured on every conversion, and the
// Meta Pixel Lead event fires. Adara CRM and GHL are separate systems —
// sending traffic to Adara used to split the funnel and drop attribution.

/* The two language links were 21x18 — the smallest controls on a bilingual
   site. Padding plus a negative margin gives them ~44px boxes without
   changing the header's visible height. */
const LANG_HIT = 'inline-flex items-center px-2.5 py-3 -my-3 ';

export default function Header({
  t,
  lang,
  swapLangUrl,
  solid = false,
  isHome = true,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const virtualTourLabel = lang === 'en' ? 'Virtual tour' : 'Tour virtual';
  const homePath = lang === 'en' ? '/en' : '/';
  // Section anchors resolve within the homepage document; from subpages
  // they navigate back to it.
  const anchor = (id: string) => (isHome ? `#${id}` : `${homePath}#${id}`);

  const NAV_LINKS: NavLink[] = [
    { id: 'acerca', key: 'project', href: anchor('acerca') },
    { id: 'suspiro', key: 'suspiro', href: anchor('suspiro') },
    {
      id: 'masterplan',
      key: 'masterplan',
      children: [
        { label: t.nav.masterplan, href: anchor('masterplan') },
        { label: virtualTourLabel, href: anchor('tour-virtual') },
      ],
    },
    { id: 'inversion', key: 'investment', href: anchor('inversion') },
    { id: 'testimonios', key: 'testimonials', href: anchor('testimonios') },
    {
      id: 'jjf-creando',
      label: 'JJF Creando',
      href: 'https://jjfcreando.com/',
      external: true,
    },
    // Owners' login, requested by the owner next to JJF Creando. The portal
    // is noindex, so the link carries nofollow; ?lang= opens it in the
    // visitor's language.
    {
      id: 'propietarios',
      key: 'owners',
      href: `${ORG.ownersPortal}?lang=${lang}`,
      external: true,
      rel: 'nofollow',
      ariaLabel:
        lang === 'en'
          ? 'Owners: sign in to the owners portal'
          : 'Propietarios: iniciar sesión en el portal de propietarios',
      pill: true,
    },
  ];

  const linkText = (link: NavLink) =>
    link.label ?? (link.key ? t.nav[link.key] : link.id);
  const linkRel = (link: NavLink) =>
    link.external
      ? ['noopener', 'noreferrer', link.rel].filter(Boolean).join(' ')
      : undefined;

  const scheduleClose = () => {
    if (dropdownTimer.current) window.clearTimeout(dropdownTimer.current);
    dropdownTimer.current = window.setTimeout(() => setOpenDropdown(null), 140);
  };
  const cancelClose = () => {
    if (dropdownTimer.current) window.clearTimeout(dropdownTimer.current);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled || solid
          ? 'bg-brand-verde-osc/95 backdrop-blur-md py-3 border-b border-brand-oro/15 shadow-[0_10px_30px_-22px_rgb(0_0_0_/_0.65)]'
          : 'bg-transparent py-4'
      }`}
    >
      <div className="w-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-6">
        <a
          href={lang === 'en' ? '/en' : '/'}
          aria-label="Selvadentro"
          className="shrink-0"
        >
          <img
            src="/logo-cream-sm.webp"
            alt="Selvadentro · tierra de cenotes"
            width={1754}
            height={625}
            className="h-[2.8125rem] sm:h-[3.375rem] w-auto block"
          />
        </a>

        {/* Desktop nav + lang + CTA — all right-aligned. Measured budget:
            at 1280px the bar had ~23px to spare, and the 15px type + 32px
            gaps eat ~80px more than the 13px set. So gaps are 16px, the
            owners pill is icon-only and the CTA slimmer below 1440px, and the
            larger set waits until 1680px, where the labelled pill still fits.
            Re-measure 1280/1440/1680 (ES and EN) before adding anything here. */}
        <div className="hidden xl:flex items-center gap-4 min-[1680px]:gap-8 ml-auto">
          <nav className="flex items-center gap-4 min-[1680px]:gap-8 text-brand-crema/85 text-[13px] min-[1680px]:text-[15px] font-medium uppercase tracking-[0.14em]">
            {NAV_LINKS.map((link) => {
              if (link.children) {
                const isOpen = openDropdown === link.id;
                return (
                  <div
                    key={link.id}
                    className="relative"
                    onMouseEnter={() => {
                      cancelClose();
                      setOpenDropdown(link.id);
                    }}
                    onMouseLeave={scheduleClose}
                  >
                    <button
                      type="button"
                      className="flex items-center gap-1 hover:text-brand-oro transition-colors uppercase tracking-[0.14em]"
                      onClick={() => setOpenDropdown(isOpen ? null : link.id)}
                      aria-expanded={isOpen}
                      aria-haspopup="menu"
                    >
                      {linkText(link)}
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`absolute left-1/2 -translate-x-1/2 top-full pt-3 transition-all duration-200 ${
                        isOpen
                          ? 'opacity-100 visible'
                          : 'opacity-0 invisible pointer-events-none'
                      }`}
                    >
                      <div
                        role="menu"
                        className="min-w-[220px] bg-brand-verde-osc/98 backdrop-blur-md border border-brand-crema/10 rounded-xl shadow-xl shadow-black/25 py-2"
                      >
                        {link.children.map((child) => (
                          <a
                            key={child.label}
                            href={child.href}
                            target={child.external ? '_blank' : undefined}
                            rel={child.external ? 'noopener noreferrer' : undefined}
                            className="block px-5 py-2.5 text-[13px] uppercase tracking-[0.14em] text-brand-crema/85 hover:bg-brand-crema/5 hover:text-brand-oro transition-colors"
                            onClick={() => setOpenDropdown(null)}
                            role="menuitem"
                          >
                            {child.label}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <a
                  key={link.id}
                  href={link.href ?? `#${link.id}`}
                  target={link.external ? '_blank' : undefined}
                  rel={linkRel(link)}
                  aria-label={link.ariaLabel}
                  title={link.pill ? link.ariaLabel : undefined}
                  className={
                    link.pill
                      ? 'inline-flex items-center justify-center gap-1.5 h-8 w-8 -my-1.5 min-[1440px]:w-auto min-[1440px]:px-3.5 rounded-full border border-brand-crema/35 text-brand-crema hover:border-brand-oro hover:text-brand-oro transition-colors uppercase tracking-[0.14em] whitespace-nowrap'
                      : 'hover:text-brand-oro transition-colors uppercase tracking-[0.14em]'
                  }
                >
                  {link.pill ? (
                    <>
                      <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="hidden min-[1440px]:inline">{linkText(link)}</span>
                    </>
                  ) : (
                    linkText(link)
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 text-[13px] font-semibold tracking-[0.18em]">
            <a
              href={lang === 'es' ? '#' : swapLangUrl}
              aria-current={lang === 'es' ? 'true' : undefined}
              className={
                lang === 'es'
                  ? 'text-brand-oro underline underline-offset-4 decoration-brand-oro decoration-[1.5px]'
                  : 'text-brand-crema/60 hover:text-brand-crema transition-colors'
              }
            >
              ES
            </a>
            <span className="text-brand-crema/40">·</span>
            <a
              href={lang === 'en' ? '#' : swapLangUrl}
              aria-current={lang === 'en' ? 'true' : undefined}
              className={
                lang === 'en'
                  ? 'text-brand-oro underline underline-offset-4 decoration-brand-oro decoration-[1.5px]'
                  : 'text-brand-crema/60 hover:text-brand-crema transition-colors'
              }
            >
              EN
            </a>
          </div>

          {/* Every page carries the lead form (PageLayout), so the CTA
              always scrolls locally instead of navigating home. */}
          <a
            href="#contacto"
            className="btn-primary text-sm whitespace-nowrap px-5 min-[1440px]:px-7"
          >
            {t.nav.cta}
          </a>
        </div>

        {/* Mobile: always-visible lang toggle + menu button */}
        <div className="xl:hidden ml-auto flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.18em]">
            <a
              href={lang === 'es' ? '#' : swapLangUrl}
              aria-current={lang === 'es' ? 'true' : undefined}
              className={
                lang === 'es'
                  ? `${LANG_HIT} text-brand-oro underline underline-offset-4 decoration-brand-oro decoration-[1.5px]`
                  : `${LANG_HIT} text-brand-crema/70 hover:text-brand-crema transition-colors`
              }
            >
              ES
            </a>
            <span className="text-brand-crema/40">·</span>
            <a
              href={lang === 'en' ? '#' : swapLangUrl}
              aria-current={lang === 'en' ? 'true' : undefined}
              className={
                lang === 'en'
                  ? `${LANG_HIT} text-brand-oro underline underline-offset-4 decoration-brand-oro decoration-[1.5px]`
                  : `${LANG_HIT} text-brand-crema/70 hover:text-brand-crema transition-colors`
              }
            >
              EN
            </a>
          </div>
          <button
            className="text-brand-crema p-2 -mr-1"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {open && (
        <div className="xl:hidden bg-brand-verde-osc/98 backdrop-blur-md border-t border-brand-crema/10">
          {/* Bounded scroller: in landscape the panel ran 103px past the
              viewport with overflow-y: visible, so the primary CTA at the
              bottom could not be reached by scrolling or swiping. Also
              future-proofs the keyboard-up case on short viewports. */}
          <nav
            className="max-w-7xl mx-auto px-4 py-6 flex flex-col gap-5 text-brand-crema
                       max-h-[calc(100svh-4.5rem)] overflow-y-auto overscroll-contain"
          >
            {NAV_LINKS.map((link) => (
              <div key={link.id} className="flex flex-col gap-3">
                <a
                  href={link.href ?? `#${link.id}`}
                  target={link.external ? '_blank' : undefined}
                  rel={linkRel(link)}
                  aria-label={link.ariaLabel}
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-2 text-base font-semibold uppercase tracking-[0.14em] hover:text-brand-oro transition-colors"
                >
                  {link.pill && (
                    <KeyRound className="w-4 h-4 shrink-0 text-brand-oro" aria-hidden="true" />
                  )}
                  {linkText(link)}
                </a>
                {link.children && (
                  <div className="flex flex-col gap-2 pl-4 border-l border-brand-crema/15">
                    {link.children
                      .filter((c) => c.external)
                      .map((child) => (
                        <a
                          key={child.label}
                          href={child.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setOpen(false)}
                          className="text-sm uppercase tracking-[0.14em] text-brand-crema/80 hover:text-brand-oro transition-colors"
                        >
                          {child.label}
                        </a>
                      ))}
                  </div>
                )}
              </div>
            ))}
            <div className="flex items-center gap-2 text-sm font-semibold tracking-[0.2em]">
              <a
                href={lang === 'es' ? '#' : swapLangUrl}
                className={
                  lang === 'es'
                    ? 'text-brand-oro underline underline-offset-4 decoration-brand-oro'
                    : 'text-brand-crema/60'
                }
              >
                ES
              </a>
              <span className="text-brand-crema/40">·</span>
              <a
                href={lang === 'en' ? '#' : swapLangUrl}
                className={
                  lang === 'en'
                    ? 'text-brand-oro underline underline-offset-4 decoration-brand-oro'
                    : 'text-brand-crema/60'
                }
              >
                EN
              </a>
            </div>
            <a
              href="#contacto"
              onClick={() => setOpen(false)}
              className="btn-primary mt-2"
            >
              {t.nav.cta}
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
