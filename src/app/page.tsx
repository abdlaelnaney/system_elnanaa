import About from "@/components/About";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import Marquee from "@/components/Marquee";
import Packages from "@/components/Packages";
import RecipesTeaser from "@/components/RecipesTeaser";
import Registration from "@/components/Registration";
import Transformations from "@/components/Transformations";
import { db } from "@/db";
import type { TransformationRow } from "@/db/schema";
import { transformations } from "@/db/schema";
import { ensureSchema } from "@/lib/ensure-schema";
import { getSetting } from "@/lib/settings";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function withTimeout<T>(promise: Promise<T>, fallback: T, ms = 1200): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timeoutId = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function getTransformations(): Promise<TransformationRow[]> {
  try {
    await ensureSchema();
    return await db
      .select()
      .from(transformations)
      .where(eq(transformations.isPublished, true))
      .orderBy(desc(transformations.createdAt))
      .limit(12);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [heroImage, aboutImage, transformationRows] = await Promise.all([
    withTimeout(getSetting("hero_image"), null),
    withTimeout(getSetting("about_image"), null),
    withTimeout(getTransformations(), []),
  ]);

  return (
    <>
      <Header />
      <main>
        <Hero heroImage={heroImage ?? undefined} />
        <Marquee />
        <HowItWorks />
        <About aboutImage={aboutImage ?? undefined} />
        <Transformations initial={transformationRows} />
        <Packages />
        <RecipesTeaser />
        <Faq />
        <Registration />
      </main>
      <Footer />
    </>
  );
}
