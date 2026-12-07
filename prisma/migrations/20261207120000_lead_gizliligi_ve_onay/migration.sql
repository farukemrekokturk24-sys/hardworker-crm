-- Brief CRM maddeleri: lead gizliliği, geçici şifre, çakışma onayı,
-- acente ana hesabı, silme onayı ve Pasif / Olumsuz aşaması.

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "deleteReason" TEXT,
ADD COLUMN     "deleteRequestedAt" TIMESTAMP(3),
ADD COLUMN     "deleteRequestedById" TEXT,
ADD COLUMN     "nameKey" TEXT,
ADD COLUMN     "no" SERIAL NOT NULL;

-- Mevcut lead'lere kayıt sırasına göre kısa numara ver ("Lead 001").
UPDATE "Lead" AS l
SET "no" = s.rn
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS rn FROM "Lead") AS s
WHERE l."id" = s."id";
SELECT setval(pg_get_serial_sequence('"Lead"', 'no'), COALESCE((SELECT MAX("no") FROM "Lead"), 0) + 1, false);

-- AlterTable
ALTER TABLE "LeadStatusHistory" ADD COLUMN     "note" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "parentBrokerId" TEXT,
ADD COLUMN     "sessionVersion" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "PendingLead" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "country" TEXT,
    "purpose" TEXT,
    "message" TEXT,
    "source" TEXT NOT NULL DEFAULT 'REFERRAL',
    "projectId" TEXT,
    "createdById" TEXT,
    "referredById" TEXT,
    "matchedLeadId" TEXT,
    "matchReason" TEXT NOT NULL,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "resultLeadId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PendingLead_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PendingLead_status_idx" ON "PendingLead"("status");

-- CreateIndex
CREATE INDEX "PendingLead_createdById_idx" ON "PendingLead"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "Lead_no_key" ON "Lead"("no");

-- CreateIndex
CREATE INDEX "Lead_nameKey_idx" ON "Lead"("nameKey");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_parentBrokerId_fkey" FOREIGN KEY ("parentBrokerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_deleteRequestedById_fkey" FOREIGN KEY ("deleteRequestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendingLead" ADD CONSTRAINT "PendingLead_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendingLead" ADD CONSTRAINT "PendingLead_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendingLead" ADD CONSTRAINT "PendingLead_referredById_fkey" FOREIGN KEY ("referredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendingLead" ADD CONSTRAINT "PendingLead_matchedLeadId_fkey" FOREIGN KEY ("matchedLeadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendingLead" ADD CONSTRAINT "PendingLead_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendingLead" ADD CONSTRAINT "PendingLead_resultLeadId_fkey" FOREIGN KEY ("resultLeadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Mükerrer kontrolü için sadeleştirilmiş ad: küçük harf, Türkçe harfsiz,
-- tek boşluk, sondaki " 02" gibi sıra eki atılmış.
UPDATE "Lead"
SET "nameKey" = regexp_replace(
  regexp_replace(
    lower(translate("name", 'ÇĞİIÖŞÜçğıöşüÂÎÛâîû', 'cgiiosucgiosuaiuaiu')),
    '\s+', ' ', 'g'),
  '^\s+|\s+$| [0-9]{2}$', '', 'g');

-- Daha önce danışmanlara düşmüş bildirimlerde emlakçı müşterisinin adı ve
-- telefonu yazıyordu. Bunları lead numarasıyla değiştir (direktör ve
-- emlakçının kendi bildirimleri olduğu gibi kalır).
UPDATE "Notification" AS n
SET "title" = CASE n."kind"
      WHEN 'FOLLOW_UP' THEN 'Lead ' || lpad(l."no"::text, 3, '0') || ' için takip zamanı'
      WHEN 'DUPLICATE_LEAD' THEN 'Mükerrer kayıt: Lead ' || lpad(l."no"::text, 3, '0')
      ELSE 'Yeni müşteri adayı: Lead ' || lpad(l."no"::text, 3, '0')
    END,
    "body" = NULL
FROM "Lead" AS l, "User" AS u
WHERE n."leadId" = l."id"
  AND n."userId" = u."id"
  AND l."referredById" IS NOT NULL
  AND u."role" NOT IN ('SUPER_ADMIN', 'BROKER', 'BROKER_OWNER')
  AND n."kind" IN ('NEW_LEAD', 'DUPLICATE_LEAD', 'FOLLOW_UP');
