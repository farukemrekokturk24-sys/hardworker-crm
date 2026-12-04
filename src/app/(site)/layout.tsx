import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { DwellTracker } from "@/components/site/dwell-tracker";
import { FloatingActions } from "@/components/site/floating-actions";
import { PriceGateProvider } from "@/components/site/price-gate";
import { Assistant } from "@/components/site/assistant";
import { canSeePrices } from "@/lib/visitor";
import { getAssistantData } from "@/lib/assistant";
import { prisma } from "@/lib/prisma";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [unlocked, projects, assistant] = await Promise.all([
    canSeePrices(),
    prisma.project.findMany({
      where: { published: true },
      select: { slug: true, name: true },
      orderBy: { order: "asc" },
    }),
    getAssistantData(),
  ]);

  return (
    <PriceGateProvider unlocked={unlocked}>
      <div className="min-h-dvh flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <DwellTracker />
        <Footer projects={projects} />
        <Assistant data={assistant} />
        <FloatingActions />
      </div>
    </PriceGateProvider>
  );
}
