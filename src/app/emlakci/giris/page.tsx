import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/auth/login-screen";
import { getSession } from "@/lib/auth";
import { isBroker } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Emlakçı Girişi",
  robots: { index: false, follow: false },
};

type SP = Promise<{ next?: string }>;

export default async function EmlakciGirisPage({ searchParams }: { searchParams: SP }) {
  const session = await getSession();
  if (session) redirect(isBroker(session.role) ? "/emlakci" : "/panel");

  const { next } = await searchParams;
  return <LoginScreen mode="emlakci" next={next?.startsWith("/emlakci") ? next : "/emlakci"} />;
}
