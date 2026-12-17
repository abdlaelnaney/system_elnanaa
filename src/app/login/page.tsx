"use client";

import { ArrowLeft, KeyRound, Loader2, LogIn, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/Header";

type Mode = "client" | "trainer";

/** تسجيل الدخول الموحّد — عميل (رقم + هاتف) أو مدرب (كلمة السر) */
export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("client");
  const [id, setId] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (mode === "client") {
        if (id.trim().length === 0 || phone.trim().length < 8) {
          setError("أدخل رقم المتدرب ورقم هاتفك المسجّل");
          return;
        }
        // التحقق من صحة البيانات قبل التحويل (نفس منطق بوابة العميل)
        const res = await fetch(`/api/client?id=${encodeURIComponent(id)}&phone=${encodeURIComponent(phone)}`);
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.error ?? "المعرّف أو الهاتف غير صحيح");
          return;
        }
        router.push(`/dashboard?id=${encodeURIComponent(id)}&phone=${encodeURIComponent(phone)}`);
      } else {
        const res = await fetch("/api/coach/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, pin }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.error ?? "البريد الإلكتروني أو كلمة المرور غير صحيحة");
          return;
        }
        try {
          sessionStorage.setItem("elnanaa_coach_pin", pin);
        } catch { /* تجاهل */ }
        router.push("/trainer");
      }
    } catch {
      setError("تعذّر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-svh place-items-center bg-coal-950 px-4 py-16">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center">
          <div className="mx-auto w-fit"><LogoMark size={56} /></div>
          <h1 className="mt-5 text-2xl font-black sm:text-3xl">
            تسجيل <span className="gold-gradient-text">الدخول</span>
          </h1>
          <p className="mt-2 text-xs text-bone/50">اختر نوع حسابك للمتابعة</p>
        </div>

        {/* تبويب النوع */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-coal-900/70 p-2">
          {([
            { key: "client", label: "عميل", icon: User },
            { key: "trainer", label: "مدرب", icon: KeyRound },
          ] as const).map((t) => (
            <button key={t.key} onClick={() => { setMode(t.key); setError(""); }}
              className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-black transition ${mode === t.key ? "bg-gold-500 text-coal-950" : "text-bone/55 hover:text-gold-300"}`}>
              <t.icon size={16} />
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-5 rounded-[1.75rem] border border-white/10 bg-coal-900/70 p-6 backdrop-blur-xl">
          {mode === "client" ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">رقم المتدرب *</label>
                <input required value={id} onChange={(e) => setId(e.target.value)}
                  className="field text-center font-black tabular-nums" placeholder="#12" dir="ltr" />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">رقم الهاتف المسجّل *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)}
                  className="field" placeholder="01xxxxxxxxx" dir="ltr" />
              </div>
              <p className="text-[10px] leading-5 text-bone/40">
                رقم المتدرب تحصل عليه بعد التسجيل —{" "}
                <Link href="/#register" className="font-black text-gold-300 underline underline-offset-2">ليس لديك حساب؟ سجّل من نموذج الاشتراك</Link>
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">البريد الإلكتروني *</label>
                <div className="relative">
                  <Mail size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-bone/35" />
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    className="field pr-10 text-left" placeholder="البريد الإلكتروني" dir="ltr" autoComplete="email" autoFocus />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-bone/60">كلمة المرور *</label>
                <input required type="password" value={pin} onChange={(e) => setPin(e.target.value)}
                  className="field text-center tracking-[0.2em]" placeholder="••••••••" dir="ltr" autoComplete="current-password" />
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-2xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-[11px] font-bold leading-6 text-red-200">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="btn-shine mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-l from-gold-300 to-gold-600 py-3.5 text-sm font-black text-coal-950 transition-transform hover:scale-[1.02] disabled:opacity-60">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
            {loading ? "جارٍ التحقق…" : mode === "client" ? "دخول بوابة العميل" : "دخول لوحة التدريب"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-bone/50 transition hover:text-gold-300">
            <ArrowLeft size={14} />
            العودة للموقع الرئيسي
          </Link>
          {mode === "trainer" && (
            <Link href="/trainer" className="mr-4 inline-flex items-center gap-2 text-xs font-black text-gold-300 transition hover:text-gold-200">
              فتح لوحة المدرب
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
