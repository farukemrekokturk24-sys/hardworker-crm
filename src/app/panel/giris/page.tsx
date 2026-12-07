import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/auth/login-screen";
import { getSession } from "@/lib/auth";
import { isBroker } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Ofis Girişi",
  robots: { index: false, follow: false },
};

type SP = Promise<{ next?: string; tip?: string }>;

export default async function OfisGirisPage({ searchParams }: { searchParams: SP }) {
  const session = await getSession();
  if (session) redirect(isBroker(session.role) ? "/emlakci" : "/panel");

  const { next, tip } = await searchParams;
  // Eski "?tip=emlakci" linkleri ve /emlakci adreslerinden gelenler emlakçı girişine.
  if (tip === "emlakci" || next?.startsWith("/emlakci")) {
    redirect(`/emlakci/giris${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  }

  return <LoginScreen mode="ofis" next={next} />;
}
