import IntakeForm from "@/components/intake/IntakeForm";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "استبيان تقييم العميل",
  description: "استبيان شامل لحساب احتياجك من السعرات والماكروز وبدء رحلتك مع الكابتن عبد الله النعناع",
};

export const dynamic = "force-dynamic";

export default function IntakePage() {
  return (
    <>
      <Header />
      <main className="min-h-svh bg-coal-950 px-4 pb-24 pt-28 sm:px-6 sm:pt-32">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <span className="text-[11px] font-black tracking-[0.25em] text-gold-400 sm:text-xs">
            ELNANAA — تقييم شامل
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
            استبيان <span className="gold-gradient-text">حساب احتياجك</span>
          </h1>
          <p className="mt-4 text-[13px] leading-7 text-bone/60 sm:text-sm">
            دقيقة ونصف فقط… نأخذ قياساتك وهدفك ونمط حياتك، ونحسب لك سعراتك وماكروزك
            تلقائياً ليبدأ الكابتن في إعداد خطتك.
          </p>
        </div>
        <IntakeForm />
      </main>
      <Footer />
    </>
  );
}
