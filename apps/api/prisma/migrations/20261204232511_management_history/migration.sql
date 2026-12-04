-- AlterTable
ALTER TABLE "ClassSession" ADD COLUMN     "description" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "GymSettings" ADD COLUMN     "contactEmail" TEXT NOT NULL DEFAULT 'reception@pulse.example';

-- AlterTable
ALTER TABLE "MediaAsset" ADD COLUMN     "captions" TEXT,
ADD COLUMN     "duration" INTEGER;

-- AlterTable
ALTER TABLE "Trainer" ADD COLUMN     "bio" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "WorkoutPlanExercise" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "sets" INTEGER NOT NULL,
    "reps" INTEGER NOT NULL,
    "rest" INTEGER NOT NULL,
    "duration" INTEGER NOT NULL,

    CONSTRAINT "WorkoutPlanExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutSessionExercise" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,

    CONSTRAINT "WorkoutSessionExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MembershipFreezePeriod" (
    "id" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "start" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "end" TIMESTAMP(3),
    "extensionDays" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "MembershipFreezePeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VisitAdjustment" (
    "id" TEXT NOT NULL,
    "attendanceId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VisitAdjustment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CheckInRequest" (
    "key" TEXT NOT NULL,
    "attendanceId" TEXT NOT NULL,

    CONSTRAINT "CheckInRequest_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutPlanExercise_planId_position_key" ON "WorkoutPlanExercise"("planId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutSessionExercise_sessionId_position_key" ON "WorkoutSessionExercise"("sessionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "VisitAdjustment_attendanceId_delta_key" ON "VisitAdjustment"("attendanceId", "delta");

-- AddForeignKey
ALTER TABLE "WorkoutPlanExercise" ADD CONSTRAINT "WorkoutPlanExercise_planId_fkey" FOREIGN KEY ("planId") REFERENCES "WorkoutPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutPlanExercise" ADD CONSTRAINT "WorkoutPlanExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutSessionExercise" ADD CONSTRAINT "WorkoutSessionExercise_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "WorkoutSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembershipFreezePeriod" ADD CONSTRAINT "MembershipFreezePeriod_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "Membership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VisitAdjustment" ADD CONSTRAINT "VisitAdjustment_attendanceId_fkey" FOREIGN KEY ("attendanceId") REFERENCES "Attendance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckInRequest" ADD CONSTRAINT "CheckInRequest_attendanceId_fkey" FOREIGN KEY ("attendanceId") REFERENCES "Attendance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
