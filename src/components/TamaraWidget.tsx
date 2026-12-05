"use client";

import { createElement, useEffect, useState } from "react";
import {
  loadPaymentMethods,
  loadTamaraWidgetScript,
  refreshTamaraWidget,
  tamaraAmountInRange,
  type TamaraMethodsConfig,
} from "@/lib/tamara";

export function TamaraPromoWidget({ amount }: { amount: number }) {
  const [cfg, setCfg] = useState<TamaraMethodsConfig | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPaymentMethods()
      .then((methods) => {
        if (!cancelled) setCfg(methods.tamara);
      })
      .catch(() => {
        if (!cancelled) setCfg({ enabled: false, min_amount: null, max_amount: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const enabled = Boolean(cfg?.enabled && cfg.public_key);
  const inRange = cfg ? tamaraAmountInRange(amount, cfg) : false;
  const src = cfg?.widget_url || "";
  const publicKey = cfg?.public_key || "";

  useEffect(() => {
    if (!enabled || !src || !publicKey) return;
    let cancelled = false;
    loadTamaraWidgetScript({
      src,
      publicKey,
      lang: cfg?.locale?.startsWith("en") ? "en" : "ar",
      country: cfg?.country || "SA",
    })
      .then(() => {
        if (!cancelled) refreshTamaraWidget();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, src, publicKey, cfg?.locale, cfg?.country, amount]);

  if (!enabled || !inRange) return null;

  return (
    <div className="tamara-widget-wrap" dir="ltr">
      {createElement("tamara-widget", {
        type: "tamara-summary",
        amount: String(amount),
        "inline-type": "2",
      })}
    </div>
  );
}
