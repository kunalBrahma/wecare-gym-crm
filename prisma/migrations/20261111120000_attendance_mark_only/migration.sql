-- Attendance becomes one Present/Absent mark per person per day.
-- The time of marking is saved in "markedAt"; check-in/check-out times are dropped.

-- MemberAttendance: keep the earliest visit per member per day.
ALTER TABLE "MemberAttendance" ADD COLUMN "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE "MemberAttendance" SET "markedAt" = "checkIn";

DELETE FROM "MemberAttendance" a
USING "MemberAttendance" b
WHERE a."memberId" = b."memberId"
  AND a."date" = b."date"
  AND (a."checkIn", a."id") > (b."checkIn", b."id");

DROP INDEX "MemberAttendance_memberId_checkOut_idx";
DROP INDEX "MemberAttendance_memberId_date_idx";
ALTER TABLE "MemberAttendance" DROP COLUMN "checkIn",
DROP COLUMN "checkOut";
CREATE UNIQUE INDEX "MemberAttendance_memberId_date_key" ON "MemberAttendance"("memberId", "date");

-- EmployeeAttendance
ALTER TABLE "EmployeeAttendance" ADD COLUMN "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE "EmployeeAttendance" SET "markedAt" = COALESCE("checkIn", "editedAt", "date"::timestamp);
ALTER TABLE "EmployeeAttendance" DROP COLUMN "checkIn",
DROP COLUMN "checkOut",
DROP COLUMN "note";
