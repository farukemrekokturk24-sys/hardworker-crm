import { redirect } from "next/navigation";
import { UserCog } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { UsersManager } from "@/components/admin/users-manager";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/constants";
import { siteAdresi } from "@/lib/hesaplar";

export const metadata = { title: "Kullanıcılar" };

export default async function UsersPage() {
  const session = await requireSession();
  if (!can(session.role, "*")) redirect("/panel");

  const users = await prisma.user.findMany({
    include: {
      _count: { select: { assignedLeads: true, deals: true } },
      accountManager: { select: { id: true, name: true } },
      introducedBy: { select: { id: true, name: true } },
      parentBroker: { select: { id: true, name: true } },
    },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });

  const siteUrl = siteAdresi();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="crm-h1">Kullanıcılar
        </h1>
        <p className="crm-sub mt-1">
          {users.filter((u) => u.active).length} aktif · {users.length} toplam
        </p>
      </div>

      <UsersManager
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          company: u.company,
          role: u.role,
          active: u.active,
          shareCode: u.shareCode,
          accountManagerId: u.accountManagerId,
          accountManagerName: u.accountManager?.name ?? null,
          introducedById: u.introducedById,
          introducedByName: u.introducedBy?.name ?? null,
          parentBrokerId: u.parentBrokerId,
          parentBrokerName: u.parentBroker?.name ?? null,
          waitingFirstLogin: u.mustChangePassword,
          lastLogin: u.lastLogin?.toISOString() ?? null,
          leadCount: u._count.assignedLeads,
          dealCount: u._count.deals,
        }))}
        currentUserId={session.uid}
        siteUrl={siteUrl}
        staffOptions={users
          .filter((u) => u.active && ["SUPER_ADMIN", "SALES_MANAGER", "AGENT"].includes(u.role))
          .map((u) => ({ id: u.id, name: u.name }))}
      />
    </div>
  );
}
