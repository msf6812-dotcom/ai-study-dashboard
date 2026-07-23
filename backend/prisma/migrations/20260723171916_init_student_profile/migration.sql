-- CreateTable
CREATE TABLE "StudentProfile" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'me',
    "name" TEXT NOT NULL DEFAULT 'Student',
    "age" INTEGER NOT NULL DEFAULT 14,
    "gradeLevel" TEXT NOT NULL DEFAULT '9th Grade',
    "learningLevel" TEXT NOT NULL DEFAULT 'Beginner',
    "explanationStyles" TEXT NOT NULL DEFAULT 'Step-by-step',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
