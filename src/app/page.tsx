import { Brands } from "@/components/Brands";
import { Categories } from "@/components/Categories";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { Navbar } from "@/components/Navbar";
import { Products } from "@/components/Products";
import { Reveal } from "@/components/Reveal";
import { WhyUs } from "@/components/WhyUs";
import {
  fetchBrands,
  fetchPopularProducts,
  fetchPublicCategoryTree,
  normalizeNavCategories,
  shopSectionCategories,
  type Brand,
  type HomeProduct,
  type NavCategory,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

async function loadNavCategories(): Promise<NavCategory[]> {
  try {
    const data = await fetchPublicCategoryTree();
    return normalizeNavCategories(data);
  } catch {
    return [];
  }
}

async function loadHomeBrands(): Promise<Brand[]> {
  try {
    const res = await fetchBrands(null, {
      page: 1,
      limit: 100,
      is_active: "true",
    });
    return Array.isArray(res.data)
      ? res.data.filter((b) => b.is_active !== false)
      : [];
  } catch {
    return [];
  }
}

async function loadHomeProducts(): Promise<HomeProduct[]> {
  try {
    const res = await fetchPopularProducts({
      page: 1,
      limit: 8,
    });
    return Array.isArray(res.data) ? res.data.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const [navCategories, brands, products] = await Promise.all([
    loadNavCategories(),
    loadHomeBrands(),
    loadHomeProducts(),
  ]);
  const shopCategories = shopSectionCategories(navCategories);

  return (
    <>
      <Navbar categories={navCategories} />
      <main className="home-page">
        <div className="home-hero-anim">
          <Hero />
        </div>
        <Reveal delay={40} variant="up">
          <Categories categories={shopCategories} />
        </Reveal>
        <Reveal delay={60} variant="up">
          <Products products={products} />
        </Reveal>
        <Reveal delay={40} variant="fade">
          <Brands brands={brands} />
        </Reveal>
        <Reveal delay={50} variant="fade">
          <WhyUs />
        </Reveal>
        <Reveal delay={40} variant="up">
          <Faq />
        </Reveal>
      </main>
      <Reveal delay={20} variant="fade">
        <Footer categories={shopCategories} />
      </Reveal>
    </>
  );
}
