"use client";

import { ArrowLeft, BookOpen, LayoutDashboard, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { setUiLanguage, useUiLanguage } from "@/lib/ui-language";

const NAV_LINKS = [
  { href: "#home", label: "الرئيسية" },
  { href: "#how", label: "كيف يعمل" },
  { href: "#transformations", label: "التحوّلات" },
  { href: "#packages", label: "الباقات" },
  { href: "#recipes", label: "الوصفات" },
  { href: "#faq", label: "الأسئلة" },
];

export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <span
      className="relative grid shrink-0 place-items-center rounded-2xl border border-gold-500/40 bg-gradient-to-br from-gold-500/20 to-transparent shadow-[0_0_28px_-6px_rgba(217,164,65,0.55)]"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 64 64" width={size * 0.62} height={size * 0.62} aria-hidden>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f3cd82" />
            <stop offset="1" stopColor="#b8862f" />
          </linearGradient>
        </defs>
        <g fill="url(#lg)">
          <rect x="8" y="20" width="10" height="24" rx="3.5" />
          <rect x="18" y="26" width="7" height="12" rx="2.5" />
          <rect x="46" y="20" width="10" height="24" rx="3.5" />
          <rect x="39" y="26" width="7" height="12" rx="2.5" />
          <rect x="25" y="28" width="14" height="8" rx="4" />
        </g>
      </svg>
    </span>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const isEnglish = useUiLanguage() === "en";
  const pathname = usePathname();
const isDashboard = pathname?.startsWith("/dashboard");
  const navLabels: Record<string, string> = isEnglish
    ? {
        "#home": "Home",
        "#how": "How it works",
        "#transformations": "Transformations",
        "#packages": "Packages",
        "#recipes": "Recipes",
        "#faq": "FAQ",
      }
    : {};

  function goToSection(target: string) {
    setPagesOpen(false);
    const cleanHash = target.replace(/^.*#/, "");
    if (window.location.pathname !== "/") {
      window.location.assign(`/#${cleanHash}`);
      return;
    }
    const element = document.getElementById(cleanHash);
    if (element) {
      window.history.replaceState(null, "", `#${cleanHash}`);
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[90] transition-all duration-500 ${
        scrolled
          ? "border-b border-white/10 bg-coal-950/80 backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-20 sm:px-6 lg:px-8">
        <button type="button" onClick={() => goToSection("home")} className="group flex min-w-0 items-center gap-2 text-start sm:gap-3">
          <LogoMark size={40} />
          <span className="shrink-0 leading-none" aria-label="ELNANAA Coaching">
            <span className="block whitespace-nowrap text-sm font-black tracking-[0.12em] text-bone min-[400px]:text-lg min-[400px]:tracking-[0.18em]">
              ELNANAA
            </span>
            <span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[8px] font-bold tracking-[0.28em] text-gold-400 min-[400px]:text-[10px] min-[400px]:tracking-[0.42em]">
              COACHING
              <Sparkles size={8} className="hidden opacity-70 min-[360px]:block" />
            </span>
          </span>
        </button>
{!isDashboard && (
  <nav className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => goToSection(link.href)}
              className="relative text-sm font-semibold text-bone/70 transition-colors duration-300 hover:text-gold-300 after:absolute after:-bottom-1.5 after:right-0 after:h-px after:w-0 after:bg-gold-400 after:transition-all after:duration-300 hover:after:w-full"
            >
              {navLabels[link.href] ?? link.label}
            </button>
          ))}
        </nav>
)}

        <div className="flex items-center gap-2 sm:gap-3">
         {!isDashboard && (
      <>
            <Link 
            href="/dashboard"
            title={isEnglish ? "Client login" : "دخول المتدرب"}
            className="hidden h-11 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 text-xs font-black text-bone/70 transition hover:border-gold-500/50 hover:text-gold-300 sm:flex"
          >
            {isEnglish ? "Client login" : "دخول المتدرب"}
          </Link>
          <a
            href="#register"
            onClick={(e) => { e.preventDefault(); goToSection("register"); }}
            className="btn-shine hidden items-center gap-2 rounded-full bg-gradient-to-l from-gold-400 to-gold-600 px-6 py-2.5 text-sm font-extrabold text-coal-950 shadow-[0_10px_30px_-10px_rgba(217,164,65,0.7)] transition-transform duration-300 hover:scale-105 lg:inline-flex"
          >
            {isEnglish ? "Register" : "التسجيل"}
            <ArrowLeft size={16} />
          </a>
  </>
)}
          <button
            type="button"
            onClick={() => setUiLanguage(isEnglish ? "ar" : "en")}
            className="rounded-full border border-white/10 bg-white/5 px-2.5 py-2 text-[9px] font-black text-bone transition hover:border-gold-500/50 hover:text-gold-300 sm:px-3 sm:text-[10px]"
            aria-label={isEnglish ? "Switch to Arabic" : "Switch to English"}
          >
            {isEnglish ? "EN / AR" : "AR / EN"}
          </button>
         {!isDashboard && (
           <button
            onClick={() => setPagesOpen((value) => !value)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-bone sm:h-11 sm:w-11"
            aria-label={isEnglish ? "Pages and sections" : "قائمة الصفحات والأقسام"}
            aria-expanded={pagesOpen}
          >
            <LayoutDashboard size={18} />
          </button>
    )}
        </div>
      </div>

      {pagesOpen && !isDashboard && (
        <div className="fixed left-3 right-3 top-20 z-[95] mx-auto max-h-[calc(100dvh-6rem)] max-w-md overflow-y-auto rounded-[1.5rem] border border-gold-500/30 bg-coal-950/95 p-3 shadow-2xl backdrop-blur-xl sm:left-auto sm:right-5 sm:w-80">
          <div className="mb-2 px-3 py-2 text-[10px] font-black tracking-widest text-gold-400">
            {isEnglish ? "Pages & sections" : "الصفحات والأقسام"}
          </div>
          <nav className="grid grid-cols-2 gap-2">
            {[
              ["home", isEnglish ? "Home" : "الرئيسية"],
              ["how", isEnglish ? "How it works" : "كيف يعمل"],
              ["transformations", isEnglish ? "Transformations" : "التحولات"],
              ["packages", isEnglish ? "Packages" : "الباقات"],
              ["recipes", isEnglish ? "Recipes" : "الوصفات"],
              ["faq", isEnglish ? "FAQ" : "الأسئلة"],
              ["register", isEnglish ? "Register" : "التسجيل"],
              ["about", isEnglish ? "About the coach" : "عن الكابتن"],
            ].map(([id,label]) => (
              <button
                key={id}
                type="button"
                onClick={() => goToSection(id)}
                className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-start text-xs font-black text-bone/75 transition hover:border-gold-500/40 hover:text-gold-300"
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            <Link
              href="/dashboard"
              onClick={() => setPagesOpen(false)}
              className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-xs font-black text-gold-300"
            >
              {isEnglish ? "Client login" : "دخول المتدرب"}
            </Link>
            <Link
              href="/trainer"
              onClick={() => setPagesOpen(false)}
              className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-xs font-black text-gold-300"
            >
              {isEnglish ? "Trainer dashboard" : "لوحة المدرب"}
            </Link>
            <button
              type="button"
              onClick={() => {
                setGuideOpen(true);
                setPagesOpen(false);
              }}
              className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3 text-start text-xs font-black text-bone/75"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen size={13} />
                {isEnglish ? "User guide" : "دليل استخدام الموقع"}
              </span>
            </button>
          </div>
        </div>
      )}

      {guideOpen && (
        <div
          className="fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setGuideOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-guide-title"
            className="my-auto max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-gold-500/30 bg-coal-950 p-5 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black tracking-[0.2em] text-gold-400">
                  ELNANAA COACHING
                </p>
                <h2 id="user-guide-title" className="mt-2 text-xl font-black sm:text-2xl">
                  {isEnglish ? "Website user guide" : "دليل استخدام الموقع"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 text-bone/70 hover:text-gold-300"
                aria-label={isEnglish ? "Close guide" : "إغلاق الدليل"}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {(isEnglish
                ? [
                    ["Visitors & registration", "Choose Register, select Online or Gym Floor, complete your profile and health details, then attach the transfer receipt for Online registration."],
                    ["Existing clients", "Choose Client login and enter the registered intake ID and WhatsApp number. New clients can start from the Register section."],
                    ["Calories & daily meals", "After your coach activates your targets, use the daily food picker to select a meal, food or recipe, and portion. Edit or remove log entries to recalculate daily macros."],
                    ["Food, recipes & exercise", "Browse the food library and recipe book for nutrition details and preparation steps. Exercise cards can play an assigned YouTube embed or direct MP4/WebM video."],
                    ["Trainer", "The trainer dashboard reviews registration details, payment receipts and medical history, then assigns calorie targets, diet plans and workout plans."],
                    ["Safety", "Use the health-history fields to share chronic conditions, medication and physician contact details with the coach. For medical advice, consult a qualified clinician."],
                  ]
                : [
                    ["الزوار والتسجيل", "اختر التسجيل، ثم حدّد أونلاين أو Floor داخل الجيم. أكمل بياناتك والتاريخ الصحي؛ وارفع إيصال التحويل لمسار الأونلاين."],
                    ["المتدرب صاحب الحساب", "اختر دخول المتدرب وأدخل رقم التسجيل ورقم الواتساب المسجل. المتدرب الجديد يبدأ من قسم التسجيل."],
                    ["السعرات والوجبات اليومية", "بعد اعتماد أهدافك من الكابتن، اختر نوع الوجبة والصنف أو الوصفة والكمية. يمكنك تعديل السجل أو حذف صنف لإعادة حساب الماكروز."],
                    ["مكتبة الطعام والوصفات والتمارين", "تصفّح القيم الغذائية ومكونات الوصفات وطريقة تحضيرها. يمكن تشغيل فيديو التمرين المضاف كرابط YouTube مضمّن أو MP4/WebM."],
                    ["لوحة المدرب", "يراجع الكابتن بيانات التسجيل وإيصالات الدفع والتاريخ الطبي، ثم يضيف أهداف السعرات وخطة الطعام والبرنامج التدريبي."],
                    ["السلامة الصحية", "استخدم حقول التاريخ الطبي لإبلاغ الكابتن بالأمراض المزمنة والأدوية وبيانات الطبيب. استشر مختصاً مؤهلاً بشأن القرارات الطبية."],
                  ]
              ).map(([title, description]) => (
                <article key={title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h3 className="text-sm font-black text-gold-300">{title}</h3>
                  <p className="mt-2 text-xs leading-6 text-bone/65">{description}</p>
                </article>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setGuideOpen(false);
                  goToSection("register");
                }}
                className="btn-shine rounded-full bg-gradient-to-l from-gold-300 to-gold-600 px-5 py-3 text-xs font-black text-coal-950"
              >
                {isEnglish ? "Go to registration" : "الانتقال إلى نموذج الاشتراك"}
              </button>
              <Link
                href="/dashboard"
                onClick={() => setGuideOpen(false)}
                className="rounded-full border border-white/15 px-5 py-3 text-xs font-black text-bone/75"
              >
                {isEnglish ? "Client login" : "دخول المتدرب"}
              </Link>
            </div>
          </section>
        </div>
      )}
    </header>
  );
}
