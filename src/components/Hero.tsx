"use client";

import { motion } from "framer-motion";
import { ArrowLeft, ChevronDown, Flame, ShieldCheck } from "lucide-react";
import { useUiLanguage } from "@/lib/ui-language";

const DEFAULT_HERO = "/images/hero-coach.jpg";

const STATS = [
  { value: "+50", label: "عميل حققوا نتائج" },
  { value: "2", label: "سنة خبرة" },
  { value: "96%", label: "نسبة نجاح الخطط" },
  { value: "24/7", label: "متابعة مستمرة" },
];

/**
 * صورة الواجهة تُقرأ من جدول settings في قاعدة البيانات (Neon) على الخادم،
 * وتُمرر للمكوّن كخاصية — Fallback للصورة الافتراضية عند عدم وجود صورة مخصصة.
 */
export default function Hero({ heroImage }: { heroImage?: string }) {
  const src = heroImage && heroImage.length > 0 ? heroImage : DEFAULT_HERO;
  const isEnglish = useUiLanguage() === "en";
  const stats = isEnglish
    ? [
        { value: "+50", label: "Clients transformed" },
        { value: "2", label: "Years of experience" },
        { value: "96%", label: "Plan success rate" },
        { value: "24/7", label: "Ongoing support" },
      ]
    : STATS;

  return (
    <section id="home" className="relative flex min-h-svh flex-col overflow-hidden">
      {/* صورة الكابتن — عرض طبيعي كامل بدون تشويه */}
      <div className="absolute inset-0">
        <motion.img
          key={`${src.length}-${src.slice(0, 52)}`}
          src={src}
          alt=""
          className="h-full w-full object-cover object-center"
          initial={false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        />
        {/*
          طبقات تعتيم خفيفة:
          1) أساس خفيف جداً (bg-black/30) لقراءة النصوص على الشاشات الصغيرة فقط
          2) تدرج أفقي مركّز خلف النصوص جهة اليمين، ويتلاشى تماماً (شفاف 100%)
             في آخر 30% من الجهة المقابلة لتبقى صورة الكابتن ساطعة بألوانها الطبيعية
          3) تدرج رأسي خفيف لثبات الهيدر وللانتقال الناعم للقسم التالي
        */}
        <div className="absolute inset-0 bg-black/30 lg:bg-transparent" />
        <div className="absolute inset-0 bg-[linear-gradient(to_left,rgba(0,0,0,0.80)_0%,rgba(0,0,0,0.55)_32%,rgba(0,0,0,0.20)_58%,rgba(0,0,0,0)_70%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-coal-950/80 via-transparent to-black/35" />
      </div>

      {/* اسم البراند الإنجليزي المفرّغ في الخلفية */}
      <div className="pointer-events-none absolute -bottom-6 left-1/2 z-0 -translate-x-1/2 select-none whitespace-nowrap text-[19vw] font-black leading-none tracking-tight text-outline-faint">
        ELNANAA
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 pt-28 pb-20 sm:px-6 lg:px-8 lg:pt-32 lg:pb-24">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mb-5 inline-flex w-fit max-w-full items-center justify-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-4 py-2 text-center text-[11px] leading-5 font-bold text-gold-300 backdrop-blur-sm sm:mb-7 sm:gap-2.5 sm:px-5 sm:text-xs"
        >
          <ShieldCheck size={14} className="shrink-0 sm:hidden" />
          <ShieldCheck size={15} className="hidden shrink-0 sm:block" />
          <span>
            {isEnglish
              ? "Certified personal trainer — online coaching & gym floor training"
              : "مدرب شخصي معتمد — متابعة أونلاين وتدريب Floor داخل الجيم"}
          </span>
        </motion.div>

        <h1 className="text-shadow-soft max-w-4xl text-[2.15rem] font-black leading-[1.15] min-[400px]:text-4xl sm:text-5xl sm:leading-[1.12] lg:text-6xl xl:text-[5.2rem]">
          <motion.span
            className="block"
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {isEnglish ? "Transform your body." : "حوّل جسمك."}
          </motion.span>
          <motion.span
            className="block"
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {isEnglish ? "Build your " : "اصنع "}
            <span className="gold-gradient-text drop-shadow-[0_0_35px_rgba(217,164,65,0.35)]">
              {isEnglish ? "strongest self" : "نسختك الأقوى"}
            </span>
          </motion.span>
        </h1>

        <motion.p
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.8 }}
          className="text-shadow-soft mt-5 max-w-xl text-sm leading-7 text-bone/85 sm:mt-7 sm:text-base sm:leading-8 lg:text-lg"
        >
          {isEnglish ? (
            <>
              With Coach <span className="font-extrabold text-bone">Abdullah Elnanaa</span> — training
              and nutrition plans designed for your body and goals, with real daily support to help
              you achieve lasting results.
            </>
          ) : (
            <>
              مع الكابتن{" "}
              <span className="font-extrabold text-bone">عبد الله النعناع</span> — أنظمة
              تدريب وتغذية مصممة خصيصاً لجسمك وهدفك، مع متابعة يومية حقيقية تضمن وصولك
              لأفضل نتيجة في أسرع وقت ممكن.
            </>
          )}
        </motion.p>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.95 }}
          className="mt-8 flex w-full max-w-md flex-col items-stretch gap-3 sm:mt-10 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
        >
          <a
            href="#register"
            className="btn-shine group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-l from-gold-300 via-gold-400 to-gold-600 px-7 py-3.5 text-sm font-black text-coal-950 shadow-[0_18px_45px_-12px_rgba(217,164,65,0.75)] transition-transform duration-300 hover:scale-[1.04] active:scale-95 sm:gap-3 sm:px-8 sm:py-4 sm:text-base"
          >
            <Flame size={19} />
            {isEnglish ? "Choose your plan" : "احجز باقتك الآن"}
            <ArrowLeft size={18} className="transition-transform duration-300 group-hover:-translate-x-1.5" />
          </a>
          <a
            href="#transformations"
            className="inline-flex items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-bone backdrop-blur-md transition-all duration-300 hover:border-gold-400/60 hover:bg-gold-500/10 hover:text-gold-200 sm:gap-3 sm:px-8 sm:py-4 sm:text-base"
          >
            {isEnglish ? "See client transformations" : "شاهد تحوّلات عملائنا"}
          </a>
        </motion.div>

        {/* شريط الإحصائيات */}
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1.15 }}
          className="mt-10 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 backdrop-blur-md sm:mt-16 sm:grid-cols-4 sm:rounded-3xl"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="bg-coal-950/70 px-2 py-4 text-center sm:px-5 sm:py-6">
              <div className="text-xl font-black text-gold-300 sm:text-3xl">{stat.value}</div>
              <div className="mt-1 text-[10px] font-semibold leading-4 tracking-wide text-bone/55 sm:mt-1.5 sm:text-[11px]">
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      <motion.a
        href="#about"
        aria-label="اسحب للأسفل"
        initial={false}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: 1 }}
        className="absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-bone/50 transition-colors hover:text-gold-300 md:flex"
      >
        <span className="text-[10px] font-bold tracking-[0.35em]">
          {isEnglish ? "SCROLL DOWN" : "اسحب للأسفل"}
        </span>
        <ChevronDown size={18} className="animate-bounce" />
      </motion.a>
    </section>
  );
}
