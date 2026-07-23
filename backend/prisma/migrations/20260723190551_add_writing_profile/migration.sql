-- CreateTable
CREATE TABLE "WritingSample" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL DEFAULT 'Untitled',
    "text" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "WritingProfile" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'me',
    "avgSentenceLength" REAL NOT NULL DEFAULT 0,
    "avgWordLength" REAL NOT NULL DEFAULT 0,
    "vocabularyRichness" REAL NOT NULL DEFAULT 0,
    "readingLevel" REAL NOT NULL DEFAULT 0,
    "avgParagraphSentences" REAL NOT NULL DEFAULT 0,
    "tone" TEXT NOT NULL DEFAULT '',
    "styleSummary" TEXT NOT NULL DEFAULT '',
    "sampleCount" INTEGER NOT NULL DEFAULT 0,
    "wordsAnalyzed" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" DATETIME NOT NULL
);
