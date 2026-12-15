"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { logoSrc } from "@/data/mock";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import {
  categoryPath,
  fetchPublicCategoryTree,
  normalizeNavCategories,
  type NavCategory,
} from "@/lib/catalog";
import { ThemeToggle } from "@/lib/theme";
import { AdminNotifications } from "@/components/admin/AdminNotifications";

type NavbarProps = {
  categories?: NavCategory[];
};

function Chevron({ open = false }: { open?: boolean }) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={`nav-mega__chevron ${open ? "is-open" : ""}`}
    >
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3.5 8.5A2 2 0 0 1 5.5 6.5h3.2l1.4 1.6H18.5a2 2 0 0 1 2 2v7.4a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-9z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Navbar({ categories: seedCategories = [] }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tree, setTree] = useState<NavCategory[]>(() =>
    normalizeNavCategories(seedCategories),
  );
  const [openMegaId, setOpenMegaId] = useState<number | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<number | null>(null);
  const megaRef = useRef<HTMLElement | null>(null);
  const megaPanelId = useId();
  const { openCart, totalCount } = useCart();
  const { user, isAuthenticated, canAccessDashboard, logout } = useAuth();

  const navCategories = tree.slice(0, 8);

  useEffect(() => {
    const seeded = normalizeNavCategories(seedCategories);
    if (seeded.length) setTree(seeded);
  }, [seedCategories]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchPublicCategoryTree();
        if (cancelled) return;
        const next = normalizeNavCategories(data);
        if (next.length) setTree(next);
      } catch {
        // keep seed / empty
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!profileOpen && openMegaId == null) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest(".nav-profile")) setProfileOpen(false);
      if (!target?.closest(".nav-mega")) setOpenMegaId(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
        setOpenMegaId(null);
      }
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [profileOpen, openMegaId]);

  useEffect(() => {
    if (!open) setMobileExpanded(null);
  }, [open]);

  const closeMobile = () => setOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 text-white transition-[background,box-shadow] duration-300 ${
        scrolled
          ? "bg-brand/95 shadow-[0_8px_30px_rgba(30,101,152,0.28)] backdrop-blur-md"
          : "bg-brand"
      }`}
    >
      <div className="mx-auto flex h-[var(--nav-h)] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="relative block h-10 w-[148px] shrink-0 sm:h-11 sm:w-[168px]">
          <Image
            src={logoSrc}
            alt="أركان"
            fill
            priority
            className="object-contain object-right"
            sizes="168px"
          />
        </Link>

        <nav ref={megaRef} className="nav-mega hidden items-center gap-1 md:flex" aria-label="التصنيفات">
          <Link href="/build" className="site-nav-link">
            جمّع جهازك
          </Link>

          {navCategories.map((cat) => {
            const children = cat.children ?? [];
            const hasChildren = children.length > 0;
            const isOpen = openMegaId === cat.id;

            if (!hasChildren) {
              return (
                <Link key={cat.id} href={categoryPath(cat)} className="site-nav-link">
                  {cat.name}
                </Link>
              );
            }

            return (
              <div
                key={cat.id}
                className={`nav-mega__item ${isOpen ? "is-open" : ""}`}
                onMouseEnter={() => setOpenMegaId(cat.id)}
                onMouseLeave={() => setOpenMegaId((id) => (id === cat.id ? null : id))}
              >
                <button
                  type="button"
                  className={`site-nav-link nav-mega__trigger ${isOpen ? "is-active" : ""}`}
                  aria-expanded={isOpen}
                  aria-controls={`${megaPanelId}-${cat.id}`}
                  onClick={() =>
                    setOpenMegaId((id) => (id === cat.id ? null : cat.id))
                  }
                >
                  {cat.name}
                  <Chevron open={isOpen} />
                </button>

                <div
                  id={`${megaPanelId}-${cat.id}`}
                  className={`nav-mega__panel ${isOpen ? "is-open" : ""}`}
                  role="region"
                  aria-label={`تصنيفات ${cat.name}`}
                  hidden={!isOpen}
                >
                  <div className="nav-mega__panel-inner">
                    <div className="nav-mega__head">
                      <div className="nav-mega__head-copy">
                        <span className="nav-mega__eyebrow">تصنيفات فرعية</span>
                        <p className="nav-mega__title">{cat.name}</p>
                      </div>
                      <Link
                        href={categoryPath(cat)}
                        className="nav-mega__all"
                        onClick={() => setOpenMegaId(null)}
                      >
                        عرض الكل
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                          <path
                            d="M15 5l-7 7 7 7"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </Link>
                    </div>

                    <ul className="nav-mega__grid">
                      {children.map((child, index) => (
                        <li key={child.id}>
                          <Link
                            href={categoryPath(child)}
                            className="nav-mega__child"
                            style={{ animationDelay: `${index * 35}ms` }}
                            onClick={() => setOpenMegaId(null)}
                          >
                            <span className="nav-mega__child-icon">
                              <FolderIcon />
                            </span>
                            <span className="nav-mega__child-copy">
                              <strong>{child.name}</strong>
                              <small>تصفّح المنتجات</small>
                            </span>
                            <span className="nav-mega__child-arrow" aria-hidden>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                <path
                                  d="M15 5l-7 7 7 7"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {canAccessDashboard ? <AdminNotifications variant="store" /> : null}
          <ThemeToggle />
          <div className="nav-profile relative">
            <button
              type="button"
              aria-label="حسابي"
              aria-expanded={profileOpen}
              className="nav-icon-btn"
              onClick={() => setProfileOpen((v) => !v)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M5 19.2c1.6-3.2 4-4.7 7-4.7s5.4 1.5 7 4.7"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {profileOpen && (
              <div className="nav-profile__menu" role="menu">
                <p className="px-3 py-2 text-sm font-semibold text-ink-muted">
                  {isAuthenticated
                    ? `يا هلا، ${user?.name || "مستخدم"}`
                    : "يا هلا فيك في أركان"}
                </p>
                {!isAuthenticated ? (
                  <Link
                    href="/account"
                    role="menuitem"
                    className="nav-profile__item"
                    onClick={() => setProfileOpen(false)}
                  >
                    تسجيل الدخول / حساب جديد
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/account"
                      role="menuitem"
                      className="nav-profile__item"
                      onClick={() => setProfileOpen(false)}
                    >
                      حسابي
                    </Link>
                    {canAccessDashboard && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        className="nav-profile__item"
                        onClick={() => setProfileOpen(false)}
                      >
                        لوحة التحكم
                      </Link>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="nav-profile__item"
                      onClick={async () => {
                        setProfileOpen(false);
                        await logout();
                      }}
                    >
                      تسجيل الخروج
                    </button>
                  </>
                )}
                <Link
                  href="/track"
                  role="menuitem"
                  className="nav-profile__item"
                  onClick={() => setProfileOpen(false)}
                >
                  تتبع طلب
                </Link>
                <Link
                  href="/#products"
                  role="menuitem"
                  className="nav-profile__item"
                  onClick={() => setProfileOpen(false)}
                >
                  تسوّق الحين
                </Link>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label={`سلة التسوق${totalCount ? `، ${totalCount} منتجات` : ""}`}
            className="nav-icon-btn relative"
            onClick={openCart}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M3.5 5h1.6l1.2 10.2a1.8 1.8 0 0 0 1.8 1.6h8.7a1.8 1.8 0 0 0 1.75-1.4L20.5 8H7.1"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="10" cy="20" r="1.35" fill="currentColor" />
              <circle cx="17" cy="20" r="1.35" fill="currentColor" />
            </svg>
            {totalCount > 0 && (
              <span className="nav-cart-badge">{totalCount > 99 ? "99+" : totalCount}</span>
            )}
          </button>

          <button
            type="button"
            aria-label="القائمة"
            aria-expanded={open}
            className="nav-icon-btn md:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              {open ? (
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-brand px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <Link
              href="/build"
              className="site-nav-link site-nav-link--mobile"
              onClick={closeMobile}
            >
              جمّع جهازك
            </Link>

            {navCategories.map((cat) => {
              const children = cat.children ?? [];
              const hasChildren = children.length > 0;
              const expanded = mobileExpanded === cat.id;

              if (!hasChildren) {
                return (
                  <Link
                    key={cat.id}
                    href={categoryPath(cat)}
                    className="site-nav-link site-nav-link--mobile"
                    onClick={closeMobile}
                  >
                    {cat.name}
                  </Link>
                );
              }

              return (
                <div key={cat.id} className="nav-mobile-cat">
                  <div className="nav-mobile-cat__row">
                    <Link
                      href={categoryPath(cat)}
                      className="site-nav-link site-nav-link--mobile nav-mobile-cat__link"
                      onClick={closeMobile}
                    >
                      {cat.name}
                    </Link>
                    <button
                      type="button"
                      className={`nav-mobile-cat__toggle ${expanded ? "is-open" : ""}`}
                      aria-expanded={expanded}
                      aria-label={expanded ? "إخفاء الفروع" : "عرض الفروع"}
                      onClick={() =>
                        setMobileExpanded((id) => (id === cat.id ? null : cat.id))
                      }
                    >
                      <Chevron open={expanded} />
                    </button>
                  </div>
                  {expanded ? (
                    <ul className="nav-mobile-cat__children">
                      {children.map((child) => (
                        <li key={child.id}>
                          <Link
                            href={categoryPath(child)}
                            className="nav-mobile-cat__child"
                            onClick={closeMobile}
                          >
                            <span className="nav-mobile-cat__dot" aria-hidden />
                            {child.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}

            <button
              type="button"
              className="mt-1 rounded-md bg-accent px-3 py-3 text-center text-base font-bold text-white"
              onClick={() => {
                closeMobile();
                openCart();
              }}
            >
              فتح السلة {totalCount > 0 ? `(${totalCount})` : ""}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
