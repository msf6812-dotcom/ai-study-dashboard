-- CreateTable
CREATE TABLE "Assignment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT 'General',
    "teacher" TEXT NOT NULL DEFAULT '',
    "type" TEXT NOT NULL DEFAULT 'Other',
    "dueDate" DATETIME,
    "difficulty" TEXT NOT NULL DEFAULT 'Medium',
    "estimatedMinutes" INTEGER,
    "targetGrade" INTEGER,
    "predictedGrade" INTEGER,
    "actualGrade" INTEGER,
    "instructions" TEXT NOT NULL DEFAULT '',
    "rubric" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'Not Started',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
