import ClientPortal from "@/components/client/ClientPortal";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "بوابة العميل",
  description: "اعرض خطتك التدريبية والغذائية وتابع تقدمك الأسبوعي",
};

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  return (
    <>
      <Header />
      <main className="min-h-svh bg-coal-950 px-4 pb-24 pt-28 sm:px-6 sm:pt-32">
        <div className="mx-auto mb-9 max-w-2xl text-center">
          <span className="text-[11px] font-black tracking-[0.25em] text-gold-400 sm:text-xs">
            ELNANAA — بوابة المتدرب
          </span>
          <h1 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
            خطتك <span className="gold-gradient-text">ومتابعتك</span>
          </h1>
          <p className="mt-3 text-[13px] leading-7 text-bone/60">
            نظامك الغذائي وجدولك التدريبي ومتابعتك الأسبوعية — كل شيء في مكان واحد.
          </p>
        </div>
        <ClientPortal />
      </main>
      <Footer />
    </>
  );
}
