import Image from "next/image";
import Link from "next/link";
import { logoSrc } from "@/data/mock";
import { categoryPath, type HomeCategory } from "@/lib/catalog";

type FooterProps = {
  categories?: Array<Pick<HomeCategory, "id" | "name" | "slug">>;
};

const socialLinks = [
  {
    id: "facebook",
    label: "فيسبوك",
    href: "https://www.facebook.com/profile.php?id=61574668708962",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M14 8.2h2.2V5H14c-2.2 0-3.7 1.5-3.7 3.8V11H8v3.2h2.3V21h3.3v-6.8H16l.5-3.2h-2.7V9.2c0-.6.3-1 1-1z" />
      </svg>
    ),
  },
  {
    id: "instagram",
    label: "إنستغرام",
    href: "https://www.instagram.com/arkan_tech1",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect
          x="3.5"
          y="3.5"
          width="17"
          height="17"
          rx="5"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "snapchat",
    label: "سناب شات",
    href: "https://www.snapchat.com/@arkantech25",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M12 3.2c2.7 0 4.6 1.9 4.6 4.7 0 1.6-.3 2.8.5 3.7.4.4.9.6 1.4.7.2 0 .3.2.3.4 0 .5-.7.9-1.4 1.1-.2.9-.7 1.7-1.4 2.3.5.3 1.1.6 1.8.9.3.1.4.4.3.7-.2.7-1.5 1.1-2.4 1.3-.5.7-1.7 1.5-3.7 1.5s-3.2-.8-3.7-1.5c-.9-.2-2.2-.6-2.4-1.3-.1-.3 0-.6.3-.7.7-.3 1.3-.6 1.8-.9-.7-.6-1.2-1.4-1.4-2.3-.7-.2-1.4-.6-1.4-1.1 0-.2.1-.4.3-.4.5-.1 1-.3 1.4-.7.8-.9.5-2.1.5-3.7 0-2.8 1.9-4.7 4.6-4.7z" />
      </svg>
    ),
  },
  {
    id: "tiktok",
    label: "تيك توك",
    href: "https://www.tiktok.com/@arkan.tech",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M14.2 3h2.3c.2 1.5 1 2.9 2.2 3.8 1 .8 2.1 1.2 3.3 1.3v2.4c-1.5 0-2.9-.4-4.2-1.1v5.8c0 3.5-2.8 6.3-6.3 6.3S5.2 18.7 5.2 15.2 8 8.9 11.5 8.9c.3 0 .6 0 .9.1v2.5c-.3-.1-.6-.1-.9-.1-2.1 0-3.8 1.7-3.8 3.8s1.7 3.8 3.8 3.8 3.8-1.7 3.8-3.8V3z" />
      </svg>
    ),
  },
] as const;

export function Footer({ categories = [] }: FooterProps) {
  return (
    <footer className="bg-brand text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr] lg:px-8">
        <div>
          <div className="relative mb-4 h-10 w-[140px]">
            <Image
              src={logoSrc}
              alt="أركان"
              fill
              className="object-contain object-right"
              sizes="140px"
            />
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-white/70">
            متجر أركان للأجهزة الإلكترونية — جودة، ضمان، وتوصيل سريع.
          </p>
          <p className="mt-4 text-sm font-semibold text-white">موقع المتجر</p>
          <a
            href="https://maps.google.com/?q=8606+شارع+أم+مانع+المدينة+المنورة"
            target="_blank"
            rel="noreferrer"
            className="mt-2 block max-w-sm text-sm leading-6 text-white/70 hover:text-white"
          >
            8606 شارع أم مانع، أسماء بنت عمرو، الأنصارية، شوران - المدينة المنورة
          </a>

          <div className="site-footer-social">
            <h3 className="site-footer-social__title">تابعنا على</h3>
            <ul className="site-footer-social__list" aria-label="حسابات التواصل">
              {socialLinks.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`site-footer-social__link site-footer-social__link--${item.id}`}
                    aria-label={item.label}
                    title={item.label}
                  >
                    {item.icon}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">التصنيفات</h3>
          <ul className="space-y-2 text-sm text-white/70">
            {categories.length === 0 ? (
              <li>قريبًا</li>
            ) : (
              categories.map((cat) => (
                <li key={cat.id}>
                  <Link href={categoryPath(cat)} className="hover:text-white">
                    {cat.name}
                  </Link>
                </li>
              ))
            )}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">تواصل</h3>
          <ul className="space-y-2 text-sm text-white/70">
            <li>اتصل بنا الآن</li>
            <li>
              <a href="tel:+966550900963" dir="ltr" className="hover:text-white">
                +966 55 090 0963
              </a>
            </li>
            <li>
              البريد الإلكتروني:{" "}
              <a href="mailto:info@Arkantech.net" dir="ltr" className="hover:text-white">
                info@Arkantech.net
              </a>
            </li>
            <li>
              <Link href="#brands" className="hover:text-white">
                شركاؤنا
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        حقوق النشر © {new Date().getFullYear()} أركان تيك. جميع الحقوق محفوظة.
      </div>
    </footer>
  );
}
