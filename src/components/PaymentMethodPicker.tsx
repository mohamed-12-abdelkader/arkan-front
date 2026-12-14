"use client";

import { useEffect, useState } from "react";
import {
  loadPaymentMethods,
  type PaymentMethodsConfig,
} from "@/lib/tamara";
import { apiRequest } from "@/lib/api";

export type StorePaymentMethod = "cod" | "paymob" | "tamara";

function TamaraLogo() {
  return (
    <svg
      className="checkout-pay__logo"
      width="72"
      height="18"
      viewBox="0 0 72 18"
      aria-hidden
    >
      <rect width="72" height="18" rx="4" fill="#D21F73" />
      <text
        x="36"
        y="13"
        textAnchor="middle"
        fill="#fff"
        fontSize="9"
        fontFamily="Cairo, sans-serif"
        fontWeight="700"
      >
        tamara
      </text>
    </svg>
  );
}

const OPTIONS: Array<{
  value: StorePaymentMethod;
  title: string;
  hint: string;
}> = [
  {
    value: "paymob",
    title: "بطاقة مدى / فيزا / ماستركارد",
    hint: "دفع آمن بالبطاقة عبر Paymob",
  },
  {
    value: "tamara",
    title: "تمارا",
    hint: "قسّمها على 4 دفعات بدون فوائد",
  },
];

function firstOnlineMethod(cfg: PaymentMethodsConfig | null): StorePaymentMethod {
  if (cfg?.paymob) return "paymob";
  if (cfg?.tamara.enabled) return "tamara";
  return "paymob";
}

function tamaraRangeMessage(cfg: PaymentMethodsConfig["tamara"], amount: number) {
  if (cfg.min_amount && amount < cfg.min_amount) {
    return `متاح للطلبات من ${cfg.min_amount} ر.س`;
  }
  if (cfg.max_amount && amount > cfg.max_amount) {
    return `متاح للطلبات حتى ${cfg.max_amount} ر.س`;
  }
  return null;
}

export function PaymentMethodPicker({
  value,
  onChange,
  amount,
  phone,
}: {
  value: StorePaymentMethod;
  onChange: (value: StorePaymentMethod) => void;
  /** Order total — used for Tamara's min/max range and eligibility check */
  amount?: number;
  /** Customer phone — used for Tamara's pre-checkout eligibility */
  phone?: string;
}) {
  const [config, setConfig] = useState<PaymentMethodsConfig | null>(null);
  const [tamaraEligible, setTamaraEligible] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadPaymentMethods()
      .then((cfg) => {
        if (!cancelled) setConfig(cfg);
      })
      .catch(() => {
        if (!cancelled)
          setConfig({
            currency: "SAR",
            cod: false,
            paymob: true,
            tamara: { enabled: false, min_amount: null, max_amount: null },
          });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const total = Number(amount) || 0;
  const digits = (phone || "").replace(/\D/g, "");
  const tamaraEnabled = Boolean(config?.tamara.enabled);
  const instalments = Number(config?.tamara.instalments) || 4;
  const singleCheckout = config?.tamara.single_checkout !== false;

  useEffect(() => {
    if (!tamaraEnabled || total <= 0 || digits.length < 9) {
      setTamaraEligible(true);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      apiRequest<{ is_eligible: boolean }>("/payments/tamara/eligibility", {
        body: { phone: digits, amount: total },
      })
        .then((res) => {
          if (!cancelled) setTamaraEligible(res.is_eligible !== false);
        })
        .catch(() => {
          if (!cancelled) setTamaraEligible(true);
        });
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tamaraEnabled, total, digits]);

  const visible = OPTIONS.filter((opt) => {
    if (!config) return opt.value === "paymob";
    if (opt.value === "paymob") return config.paymob;
    return config.tamara.enabled;
  });

  const tamaraBlockedReason =
    config && config.tamara.enabled
      ? tamaraRangeMessage(config.tamara, total) ??
        (tamaraEligible ? null : "تمارا غير متاحة لهذا الرقم حالياً")
      : null;

  // If the selected method becomes unavailable, fall back to an online method
  const selectedHidden =
    value === "cod" || (config != null && !visible.some((opt) => opt.value === value));
  const selectedBlocked = value === "tamara" && Boolean(tamaraBlockedReason);
  useEffect(() => {
    if (selectedHidden || selectedBlocked) onChange(firstOnlineMethod(config));
  }, [selectedHidden, selectedBlocked, config, onChange]);

  return (
    <fieldset className="checkout-pay">
      <legend className="mb-1 text-sm font-semibold text-ink">طريقة الدفع</legend>
      {visible.map((opt) => {
        const disabled = opt.value === "tamara" && Boolean(tamaraBlockedReason);
        const hint =
          opt.value === "tamara"
            ? singleCheckout
              ? `ادفع الآن أو قسّمها حتى ${instalments} دفعات بدون فوائد`
              : `قسّمها على ${instalments} دفعات بدون فوائد`
            : opt.hint;
        return (
          <label
            key={opt.value}
            className={`checkout-pay__option ${value === opt.value ? "is-active" : ""} ${
              disabled ? "is-disabled" : ""
            }`}
            aria-disabled={disabled}
          >
            <input
              type="radio"
              name="payment_method"
              checked={value === opt.value}
              disabled={disabled}
              onChange={() => onChange(opt.value)}
            />
            <span>
              <strong className="flex items-center gap-2 text-sm text-ink">
                {opt.value === "tamara" ? <TamaraLogo /> : null}
                {opt.title}
              </strong>
              <span className="block text-xs text-ink-muted">
                {disabled ? tamaraBlockedReason : hint}
              </span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
