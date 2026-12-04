"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";

/** Tek bildirimi okundu işaretler — yalnızca kendi bildirimini. */
export async function bildirimOkundu(id: string) {
  const s = await requireSession();
  await prisma.notification.updateMany({
    where: { id, userId: s.uid, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/panel");
  revalidatePath("/emlakci");
}

/** Kullanıcının tüm bildirimlerini okundu işaretler. */
export async function hepsiOkundu() {
  const s = await requireSession();
  await prisma.notification.updateMany({
    where: { userId: s.uid, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/panel");
  revalidatePath("/emlakci");
}
