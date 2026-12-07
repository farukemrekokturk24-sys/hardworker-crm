import { Layers } from "lucide-react";
import { UnitsManager } from "@/components/admin/units-manager";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { GIZLILIK_ALANLARI, maskeliAd } from "@/lib/lead-gizlilik";

export const metadata = { title: "Daire Envanteri" };

export default async function UnitsPage() {
  const user = await requireSession();

  const [units, projects] = await Promise.all([
    prisma.unit.findMany({
      include: {
        project: { select: { id: true, name: true } },
        block: { select: { name: true } },
        deals: {
          where: { status: { not: "CANCELLED" } },
          select: {
            id: true, refNo: true, status: true, reservedAt: true,
            lead: { select: { id: true, name: true, ...GIZLILIK_ALANLARI } },
            agent: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: [{ project: { order: "asc" } }, { order: "asc" }],
    }),
    prisma.project.findMany({
      select: { id: true, name: true },
      orderBy: { order: "asc" },
    }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="crm-h1">Daire Envanteri
        </h1>
        <p className="crm-sub mt-1">
          {units.length} daire ·{" "}
          {units.filter((u) => u.status === "AVAILABLE").length} satışta ·{" "}
          {units.filter((u) => u.status === "RESERVED").length} rezerve ·{" "}
          {units.filter((u) => u.status === "SOLD").length} satıldı
        </p>
      </div>

      <UnitsManager
        units={units.map((u) => ({
          id: u.id,
          projectId: u.projectId,
          projectName: u.project.name,
          blockName: u.block?.name ?? null,
          unitNo: u.unitNo,
          type: u.type,
          definition: u.definition,
          floor: u.floor,
          grossArea: u.grossArea,
          terraceArea: u.terraceArea,
          gardenArea: u.gardenArea,
          facing: u.facing,
          price: u.price,
          currency: u.currency,
          status: u.status,
          notes: u.notes,
          dealId: u.deals[0]?.id ?? null,
          dealRef: u.deals[0]?.refNo ?? null,
          dealStatus: u.deals[0]?.status ?? null,
          dealLeadId: u.deals[0]?.lead.id ?? null,
          dealLeadName: u.deals[0] ? maskeliAd(u.deals[0].lead, user) : null,
          agentName: u.deals[0]?.agent?.name ?? null,
          reservedAt: u.deals[0]?.reservedAt?.toISOString() ?? null,
        }))}
        projects={projects}
        canEdit={can(user.role, "units.edit")}
      />
    </div>
  );
}
