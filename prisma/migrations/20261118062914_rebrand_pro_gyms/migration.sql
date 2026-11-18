-- AlterTable
ALTER TABLE "GymSettings" ALTER COLUMN "name" SET DEFAULT 'Pro Gyms';

-- Rebrand: replace the old default name, keep any name an admin typed
UPDATE "GymSettings" SET "name" = 'Pro Gyms' WHERE "name" = 'WeCare Gym';
