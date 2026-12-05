"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Footer } from "@/components/Footer";
import { PageLoader } from "@/components/PageLoader";
import { Navbar } from "@/components/Navbar";
import { PayAgainButton } from "@/components/PayAgainButton";
import { ApiError, formatMoney } from "@/lib/api";
import {
  readPaymentContext,
  statusLabelAr,
  trackOrder,
  type ApiOrder,
} from "@/lib/commerce";

function paymentStatusAr(status?: string) {
  const map: Record<string, string> = {
    pending: "بانتظار الدفع",
    paid: "مدفوع",
    failed: "فشل",
    refunded: "مسترد",
    authorized: "مفوّض",
    partially_refunded: "استرداد جزئي",
  };
  return map[status || ""] || status || "—";
}

function isTrue(value: string | null) {
  return value === "true" || value === "1";
}

function providerLabel(provider: string | null) {
  if (provider === "tamara") return "تمارا";
  if (provider === "paymob") return "Paymob";
  return "بوابة الدفع";
}

function ResultInner() {
  const search = useSearchParams();
  const provider = (search.get("provider") || "").toLowerCase();
  const cancelled = isTrue(search.get("cancelled"));
  const pending = isTrue(search.get("pending"));
  const gatewaySuccess =
    isTrue(search.get("success")) && !pending && !cancelled;
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState("");

  useEffect(() => {
    const ctx = readPaymentContext();
    if (!ctx?.orderNumber) return;
    setOrderNumber(ctx.orderNumber);
    if (ctx.phone) {
      setPhone(ctx.phone);
      setLookupPhone(ctx.phone);
    }
  }, []);

  useEffect(() => {
    if (!orderNumber || !lookupPhone.trim()) return;
    let stopped = false;
    const loadOnce = async () => {
      try {
        const data = await trackOrder(orderNumber, lookupPhone.trim());
        if (!stopped) {
          setOrder(data);
          setCheckError("");
        }
        return data;
      } catch (err) {
        if (!stopped) {
          setOrder(null);
          setCheckError(
            err instanceof ApiError ? err.message : "تعذر التحقق من حالة الدفع",
          );
        }
        return null;
      }
    };

    (async () => {
      setChecking(true);
      const first = await loadOnce();
      if (stopped) return;
      const shouldPoll =
        pending && first?.payment_status !== "paid" && !cancelled;
      if (shouldPoll) {
        const deadline = Date.now() + 30_000;
        while (!stopped && Date.now() < deadline) {
          await new Promise((r) => setTimeout(r, 3000));
          if (stopped) return;
          const next = await loadOnce();
          if (next?.payment_status === "paid") break;
        }
      }
      if (!stopped) setChecking(false);
    })();
    return () => {
      stopped = true;
    };
  }, [orderNumber, lookupPhone, pending, cancelled]);

  const paid = order?.payment_status === "paid";
  const gate = providerLabel(provider || order?.payment_provider || null);
  const title = paid
    ? "تم تأكيد الدفع"
    : cancelled
      ? "ألغيت عملية الدفع"
      : gatewaySuccess && !order
        ? "تم استلام الدفع"
        : "لم يكتمل الدفع";

  const body = paid
    ? `السيرفر أكّد أن الدفع عبر ${gate} مدفوع والطلب بانتظار التجهيز.`
    : cancelled
      ? `ألغيت عملية الدفع عبر ${gate}. يمكنك المحاولة مرة أخرى لنفس الطلب.`
      : gatewaySuccess
        ? `${gate} أبلغت بنجاح العملية. نؤكد الحالة من الطلب المحفوظ قبل التحويل.`
        : pending
          ? `ننتظر تأكيد ${gate}. حدّث الصفحة أو انتظر لحظات.`
          : `الدفع عبر ${gate} لم يكتمل أو ما زال معلّقاً. يمكنك إعادة فتح جلسة الدفع لنفس الطلب.`;

  const canRetry =
    !!orderNumber && !!(lookupPhone.trim() || phone.trim()) && !paid;

  return (
    <main className="checkout-page pb-16">
      <div className="mx-auto max-w-xl px-4 pt-12">
        <div className="account-card text-center">
          <p className="text-sm text-ink-muted">نتيجة الدفع الإلكتروني</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink">{title}</h1>
          <p className="mt-3 text-sm text-ink-muted">{body}</p>
          {orderNumber && (
            <p className="mt-4 font-mono text-lg font-bold text-accent" dir="ltr">
              {orderNumber}
            </p>
          )}

          {checking && (
            <p className="mt-4 text-sm text-ink-muted">جاري التحقق من حالة الطلب...</p>
          )}
          {order && (
            <div className="mt-4 text-start">
              <div className="account-card__row">
                <span>حالة الطلب</span>
                <strong>{statusLabelAr(order.status)}</strong>
              </div>
              <div className="account-card__row">
                <span>حالة الدفع</span>
                <strong>{paymentStatusAr(order.payment_status)}</strong>
              </div>
              <div className="account-card__row">
                <span>الإجمالي</span>
                <strong>{formatMoney(order.total)}</strong>
              </div>
            </div>
          )}
          {checkError && <p className="checkout-error text-start">{checkError}</p>}

          {!paid && (
            <form
              className="mt-4 space-y-3 text-start"
              onSubmit={(e) => {
                e.preventDefault();
                setOrderNumber((n) => n.trim());
                setLookupPhone(phone.trim());
              }}
            >
              <label className="checkout-field">
                <span>رقم الطلب</span>
                <input
                  dir="ltr"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="ARK-..."
                />
              </label>
              <label className="checkout-field">
                <span>رقم الجوال للتحقق وإعادة الدفع</span>
                <input
                  dir="ltr"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0551234567"
                />
              </label>
              <button
                type="submit"
                className="admin-btn mt-3"
                disabled={!phone.trim() || !orderNumber.trim()}
              >
                تحقق من الدفع
              </button>
            </form>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {canRetry && (
              <PayAgainButton
                orderNumber={orderNumber}
                phone={lookupPhone.trim() || phone.trim()}
              />
            )}
            {orderNumber && (lookupPhone.trim() || phone.trim()) && (
              <Link
                href={`/track?order_number=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(lookupPhone.trim() || phone.trim())}`}
                className="admin-btn"
              >
                تتبع الطلب
              </Link>
            )}
            <Link href="/" className="admin-btn">
              الرئيسية
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutResultPage() {
  return (
    <>
      <Navbar />
      <Suspense
        fallback={
          <main className="checkout-page">
            <PageLoader label="جاري التحقق من الدفع" />
          </main>
        }
      >
        <ResultInner />
      </Suspense>
      <Footer />
    </>
  );
}
