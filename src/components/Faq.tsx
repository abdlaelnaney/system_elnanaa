"use client";

import { ChevronDown, HelpCircle } from "lucide-react";
import { useState } from "react";
import { useUiLanguage } from "@/lib/ui-language";
import Reveal from "./Reveal";

const FAQS = [
  {
    q: "هل النظام الغذائي مكلف أم فيه حرمان؟",
    a: "لا حرمان إطلاقاً. خطتك تُبنى على سعراتك المحسوبة مع بدائل متعددة لكل وجبة — تأكل أكلك المفضل بكميات محسوبة. الهدف الاستدامة لا التعذيب.",
  },
  {
    q: "هل أحتاج لمعدات نادٍ رياضي؟",
    a: "لا. جدولك يُصمم حسب معداتك المتاحة (نادي، منزل، أو خارج) وأيام التدريب التي تحددها في نموذج التسجيل.",
  },
  {
    q: "كم أستغرق للوصول لنتيجة؟",
    a: "مع الالتزام: أول تحسينات ملحوظة خلال 2-3 أسابيع، وتحوّل حقيقي خلال 8-12 أسبوعاً. النتائج تختلف حسب الالتزام والخصائص الفردية.",
  },
  {
    q: "هل أستطيع تعديل خطتي لاحقاً؟",
    a: "نعم — الكابتن يعدّل خطتك أسبوعياً بناءً على متابعتك وردودك، والبدائل الغذائية تعطيك مرونة كاملة.",
  },
  {
    q: "ماذا لو كان لدي إصابة أو حالة صحية؟",
    a: "أذكرها في نموذج التسجيل — يُعدل البرنامج ليناسب حالتك ولا يزيد الإصابة. عند الحاجة إحالة لأخصائي معتمد.",
  },
  {
    q: "كيف أدفع؟ وأين أرى خطتي؟",
    a: "الدفع عبر InstaPay أو فودافون كاش، وبعد التفعيل تظهر خطتك كاملة في بوابة العميل: النظام الغذائي والجدول التدريبي والمتابعات.",
  },
];

/** الأسئلة الشائعة — أكورديون تفاعلي */
export default function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const isEnglish = useUiLanguage() === "en";
  const faqs = isEnglish
    ? [
        { q: "Is the nutrition plan restrictive?", a: "No. Your plan is based on your calorie targets and includes flexible food alternatives. The goal is a sustainable routine, not deprivation." },
        { q: "Do I need gym equipment?", a: "Your workout plan is tailored to the equipment available to you, whether you train at a gym or at home." },
        { q: "How soon will I see results?", a: "Early progress may appear within a few weeks. Results vary based on consistency and individual factors." },
        { q: "Can my plan be adjusted?", a: "Yes. Your coach can adjust your plan based on your weekly check-ins and progress." },
        { q: "What if I have an injury or health condition?", a: "Share your condition in the registration form. Your coach can adapt training; consult a qualified clinician for medical advice." },
        { q: "How do I pay and view my plan?", a: "Online registration supports InstaPay and Vodafone Cash. Once activated, your plans appear in the client portal." },
      ]
    : FAQS;

  return (
    <section id="faq" className="relative overflow-hidden py-20 sm:py-24 lg:py-32">
      <div className="pointer-events-none absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-gold-500/[0.06] blur-[120px]" />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:px-8">
        <div>
          <Reveal>
            <div className="section-frame pt-5">
              <span className="text-[11px] font-black tracking-[0.25em] text-gold-400 sm:text-xs">
                {isEnglish ? "06 — Frequently asked questions" : "06 — الأسئلة الشائعة"}
              </span>
            </div>
            <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
              {isEnglish ? <>Questions <span className="gold-gradient-text"> & answers</span></> : <>أسئلتكم <span className="gold-gradient-text">وإجاباتنا</span></>}
            </h2>
            <p className="mt-4 text-[13px] leading-7 text-bone/60 sm:text-sm">
              {isEnglish ? "Didn't find your answer? Message the coach on WhatsApp." : "لم تجد سؤالك؟ راسل الكابتن على واتساب وسيرد عليك مباشرة."}
            </p>
            <a
              href="https://wa.me/201009611266"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-gold-500/40 px-6 py-3 text-xs font-black text-gold-300 transition hover:bg-gold-500 hover:text-coal-950"
            >
              <HelpCircle size={15} />
              {isEnglish ? "Ask on WhatsApp" : "اسأل عبر واتساب"}
            </a>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="space-y-3">
            {faqs.map((faq, i) => {
              const open = openIndex === i;
              return (
                <div
                  key={faq.q}
                  className={`overflow-hidden rounded-2xl border transition-all duration-300 ${
                    open ? "border-gold-500/40 bg-gold-500/[0.05]" : "border-white/10 bg-coal-900/60"
                  }`}
                >
                  <button
                    onClick={() => setOpenIndex(open ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start sm:px-6"
                    aria-expanded={open}
                  >
                    <span className="text-sm font-black leading-7">{faq.q}</span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180 text-gold-400" : "text-bone/40"}`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-300 ${
                      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 text-[12px] leading-8 text-bone/60 sm:px-6 sm:text-[13px]">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
