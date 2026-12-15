import { apiRequest } from "@/lib/api";

export type TamaraMethodsConfig = {
  enabled: boolean;
  min_amount: number | null;
  max_amount: number | null;
  public_key?: string | null;
  country?: string;
  locale?: string;
  instalments?: number;
  single_checkout?: boolean;
  env?: "sandbox" | "live";
  widget_url?: string | null;
};

export type PaymentMethodsConfig = {
  currency: string;
  cod: boolean;
  paymob: boolean;
  tamara: TamaraMethodsConfig;
};

export type InstallmentsEligibility = {
  allowed: boolean;
  message: string | null;
  blocked_categories: Array<{ id: number; name: string }>;
  guest_token?: string | null;
};

let cachedConfig: Promise<PaymentMethodsConfig> | null = null;

export function loadPaymentMethods() {
  if (!cachedConfig) {
    cachedConfig = apiRequest<PaymentMethodsConfig>("/payments/methods").catch(
      (err) => {
        cachedConfig = null;
        throw err;
      },
    );
  }
  return cachedConfig;
}

/** Category-level BNPL gate for cart or a single product/build. */
export function fetchInstallmentsEligibility(query?: {
  guest_token?: string | null;
  product_id?: number;
  build_id?: number;
}) {
  return apiRequest<InstallmentsEligibility>("/payments/installments-eligibility", {
    query: {
      guest_token: query?.guest_token || undefined,
      product_id: query?.product_id,
      build_id: query?.build_id,
    },
  });
}

export function normalizeSaudiMobile(raw: string) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("966") && digits.length > 9) digits = digits.slice(3);
  if (digits.startsWith("0") && digits.length >= 9) digits = digits.slice(1);
  return digits;
}

export function isValidSaudiMobile(raw: string) {
  return /^5\d{8}$/.test(normalizeSaudiMobile(raw));
}

export function isLikelyEmail(raw: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(raw || "").trim());
}

export function tamaraAmountInRange(amount: number, cfg: TamaraMethodsConfig) {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  if (cfg.min_amount && amount < cfg.min_amount) return false;
  if (cfg.max_amount && amount > cfg.max_amount) return false;
  return true;
}

declare global {
  interface Window {
    tamaraWidgetConfig?: {
      lang: string;
      country: string;
      publicKey: string;
    };
    TamaraWidget?: { init?: () => void; refresh?: () => void };
  }
}

let widgetScript: Promise<void> | null = null;

export function loadTamaraWidgetScript(opts: {
  src: string;
  publicKey: string;
  lang?: string;
  country?: string;
}) {
  if (typeof window === "undefined") return Promise.resolve();
  window.tamaraWidgetConfig = {
    lang: opts.lang || "ar",
    country: opts.country || "SA",
    publicKey: opts.publicKey,
  };
  if (widgetScript) return widgetScript;
  widgetScript = new Promise((resolve, reject) => {
    if (document.querySelector("script[data-tamara-widget]")) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = opts.src;
    script.async = true;
    script.dataset.tamaraWidget = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("تعذر تحميل ويدجت تمارا"));
    document.head.appendChild(script);
  });
  return widgetScript;
}

export function refreshTamaraWidget() {
  if (typeof window === "undefined") return;
  window.TamaraWidget?.refresh?.();
  window.TamaraWidget?.init?.();
}
