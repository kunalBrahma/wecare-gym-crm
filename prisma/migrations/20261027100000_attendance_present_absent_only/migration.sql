-- AlterEnum
BEGIN;
CREATE TYPE "AttendanceStatus_new" AS ENUM ('PRESENT', 'ABSENT');
ALTER TABLE "public"."EmployeeAttendance" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "EmployeeAttendance" ALTER COLUMN "status" TYPE "AttendanceStatus_new" USING ("status"::text::"AttendanceStatus_new");
ALTER TYPE "AttendanceStatus" RENAME TO "AttendanceStatus_old";
ALTER TYPE "AttendanceStatus_new" RENAME TO "AttendanceStatus";
DROP TYPE "public"."AttendanceStatus_old";
ALTER TABLE "EmployeeAttendance" ALTER COLUMN "status" SET DEFAULT 'PRESENT';
COMMIT;
