"use client";

import { Calculator, Dumbbell, MessageCircle, Salad, Sparkles } from "lucide-react";
import { useUiLanguage } from "@/lib/ui-language";
import Reveal from "./Reveal";

const STEPS = [
  {
    icon: Calculator,
    num: "01",
    title: "سجّل بياناتك",
    desc: "اختر مسار Floor داخل الجيم أو أونلاين وسجّل بياناتك وملفاتك في نموذج واحد.",
    badge: "#register",
  },
  {
    icon: Salad,
    num: "02",
    title: "يصلك نظامك الغذائي",
    desc: "خطة وجبات مبنية على سعراتك مع بدائل متعددة لكل وجبة — لذيذة ومغذية ومتنوعة.",
    badge: "الكابتن يصممها",
  },
  {
    icon: Dumbbell,
    num: "03",
    title: "جدولك التدريبي",
    desc: "برنامج مخصص لأيام التدريب المتاحة لديك ومجموعاتك العضلية ومستواك.",
    badge: "حسب خطتك",
  },
  {
    icon: MessageCircle,
    num: "04",
    title: "متابعة أسبوعية",
    desc: "سجّل وزنك ونسبة التزامك وأسئلتك — يرد عليك الكابتن عبد الله شخصياً ويعدّل خطتك.",
    badge: "24/7",
  },
];

/** كيف يعمل النظام — القسم التوضيحي أسفل الهيرو */
export default function HowItWorks() {
  const isEnglish = useUiLanguage() === "en";
  const steps = isEnglish
    ? [
        { icon: Calculator, num: "01", title: "Register your details", desc: "Choose online or gym-floor coaching and submit your details in one form.", badge: "Registration" },
        { icon: Salad, num: "02", title: "Get your nutrition plan", desc: "A flexible meal plan based on your calorie targets and food preferences.", badge: "Coach-designed" },
        { icon: Dumbbell, num: "03", title: "Follow your workout plan", desc: "A program tailored to your available training days, equipment and level.", badge: "Built for you" },
        { icon: MessageCircle, num: "04", title: "Weekly check-ins", desc: "Share your progress and questions; your coach reviews and adjusts your plan.", badge: "Ongoing support" },
      ]
    : STEPS;
  return (
    <section id="how" className="relative overflow-hidden py-20 sm:py-24 lg:py-32">
      <div className="pointer-events-none absolute right-1/4 top-0 h-80 w-80 rounded-full bg-gold-500/[0.06] blur-[110px]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-black tracking-[0.25em] text-gold-400 sm:text-xs">
            {isEnglish ? "01 — How it works" : "01 — كيف يعمل النظام"}
          </span>
          <h2 className="mt-4 text-3xl font-black leading-tight sm:mt-5 sm:text-4xl lg:text-5xl">
            {isEnglish ? <>Four steps <span className="gold-gradient-text">to your best self</span></> : <>أربع خطوات <span className="gold-gradient-text">لفريقك الأفضل</span></>}
          </h2>
          <p className="mt-4 text-[13px] leading-7 text-bone/60 sm:text-sm sm:leading-8">
            {isEnglish ? "One connected system from registration to coaching, all in one place." : "نظام متكامل من التسجيل إلى المتابعة — كل شيء في مكان واحد وتحت إشراف الكابتن مباشرة."}
          </p>
        </Reveal>

        <div className="relative mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* الخط الرابط بين الخطوات */}
          <div className="absolute inset-x-12 top-10 hidden h-px bg-gradient-to-l from-transparent via-gold-500/30 to-transparent lg:block" />

          {steps.map((step, i) => (
            <Reveal key={step.num} delay={i * 0.12}>
              <div className="group relative h-full rounded-[1.5rem] border border-white/10 bg-coal-900/60 p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-gold-500/40">
                <div className="relative z-10 flex items-center justify-between">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gold-500/15 text-gold-300 transition-all duration-500 group-hover:bg-gold-500 group-hover:text-coal-950">
                    <step.icon size={26} />
                  </span>
                  <span className="text-3xl font-black text-outline-faint">{step.num}</span>
                </div>
                <h3 className="mt-5 text-base font-black">{step.title}</h3>
                <p className="mt-2.5 text-[12px] leading-7 text-bone/55">{step.desc}</p>
                <span className="mt-4 inline-block rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-[10px] font-black text-gold-300">
                  {step.badge}
                </span>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.4}>
          <div className="mx-auto mt-12 flex max-w-3xl flex-col items-center gap-4 rounded-[1.75rem] border border-gold-500/25 bg-gradient-to-b from-gold-500/[0.08] to-transparent p-7 text-center">
            <Sparkles size={24} className="text-gold-400" />
            <p className="text-sm font-bold leading-8 text-bone/75">
              {isEnglish ? "It all starts with one step — " : "كل شيء يبدأ بخطوة واحدة — "}
              <a href="#register" className="font-black text-gold-300 underline underline-offset-4">
                {isEnglish ? "register using the subscription form" : "سجّل الآن في نموذج الاشتراك"}
              </a>{" "}
              {isEnglish ? "and get started with your coaching account." : "واحصل على حسابك من سعراتك خلال ثوانٍ."}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
