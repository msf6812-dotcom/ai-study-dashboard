/**
 * ============================================================================
 *  writing.service.ts — analyze the student's own writing.
 * ============================================================================
 *
 *  This measures REAL properties of text (this is genuine NLP / linguistics):
 *    • average sentence length (words per sentence)
 *    • average word length (letters per word)
 *    • vocabulary richness (how many DIFFERENT words they use)
 *    • reading level — the Flesch–Kincaid Grade formula, used by real tools
 *    • average paragraph size
 *    • tone (casual vs. formal), from clues like contractions and exclamations
 *
 *  All computed with math and rules — no AI needed.
 * ============================================================================
 */

import { prisma } from "../../db.js";

export type WritingMetrics = {
  avgSentenceLength: number;
  avgWordLength: number;
  vocabularyRichness: number;
  readingLevel: number;
  avgParagraphSentences: number;
  tone: string;
  styleSummary: string;
  wordsAnalyzed: number;
};

// Roughly count the syllables in a word (a common, simple heuristic).
function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  const trimmed = w
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return groups ? Math.max(1, groups.length) : 1;
}

function round(n: number, places = 1): number {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

// The main analysis.
export function analyze(text: string): WritingMetrics {
  const clean = text.trim();
  if (!clean) {
    return {
      avgSentenceLength: 0,
      avgWordLength: 0,
      vocabularyRichness: 0,
      readingLevel: 0,
      avgParagraphSentences: 0,
      tone: "",
      styleSummary: "",
      wordsAnalyzed: 0,
    };
  }

  // Break the text into sentences, words, and paragraphs.
  const sentences = clean.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const words = clean.match(/[A-Za-z']+/g) ?? [];
  const paragraphs = clean
    .split(/\n\s*\n/)
    .flatMap((p) => (p.includes("\n") ? p.split(/\n/) : [p]))
    .map((p) => p.trim())
    .filter(Boolean);

  const totalWords = Math.max(1, words.length);
  const totalSentences = Math.max(1, sentences.length);
  const totalParagraphs = Math.max(1, paragraphs.length);
  const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const totalLetters = words.reduce((sum, w) => sum + w.length, 0);

  const avgSentenceLength = totalWords / totalSentences;
  const avgWordLength = totalLetters / totalWords;
  const uniqueWords = new Set(words.map((w) => w.toLowerCase())).size;
  const vocabularyRichness = uniqueWords / totalWords;

  // Flesch–Kincaid Grade Level (the same formula word processors use).
  const readingLevelRaw =
    0.39 * (totalWords / totalSentences) +
    11.8 * (totalSyllables / totalWords) -
    15.59;
  const readingLevel = Math.max(1, Math.min(16, readingLevelRaw));

  const avgParagraphSentences = totalSentences / totalParagraphs;

  // Tone: gather casual vs. formal clues.
  const contractions = (clean.match(/\b\w+'\w+\b/g) ?? []).length;
  const exclamations = (clean.match(/!/g) ?? []).length;
  const firstPerson = (clean.match(/\b(i|me|my|we|us)\b/gi) ?? []).length;

  let casual = 0;
  let formal = 0;
  if (contractions > 0) casual += 1;
  if (exclamations > 0) casual += 1;
  if (firstPerson > totalWords * 0.02) casual += 1;
  if (avgSentenceLength < 14) casual += 1;
  if (avgSentenceLength > 20) formal += 2;
  if (contractions === 0) formal += 1;
  if (readingLevel > 10) formal += 1;

  const tone =
    casual > formal + 1 ? "Casual" : formal > casual + 1 ? "Formal" : "Balanced";

  // A friendly one-line summary.
  const sentenceDesc =
    avgSentenceLength < 12 ? "short" : avgSentenceLength > 20 ? "long" : "medium-length";
  const vocabDesc =
    vocabularyRichness > 0.6 ? "varied" : vocabularyRichness > 0.4 ? "moderate" : "simple";
  const styleSummary =
    `You tend to write ${sentenceDesc} sentences with a ${tone.toLowerCase()} tone, ` +
    `at about a grade-${round(readingLevel, 0)} reading level. ` +
    `Your word choice is ${vocabDesc}.`;

  return {
    avgSentenceLength: round(avgSentenceLength),
    avgWordLength: round(avgWordLength),
    vocabularyRichness: round(vocabularyRichness, 2),
    readingLevel: round(readingLevel),
    avgParagraphSentences: round(avgParagraphSentences),
    tone,
    styleSummary,
    wordsAnalyzed: words.length,
  };
}

// Rebuild the stored profile from ALL of the student's samples.
export async function recomputeProfile() {
  const samples = await prisma.writingSample.findMany();
  const combined = samples.map((s) => s.text).join("\n\n");
  const m = analyze(combined);

  return prisma.writingProfile.upsert({
    where: { id: "me" },
    update: { ...m, sampleCount: samples.length },
    create: { id: "me", ...m, sampleCount: samples.length },
  });
}

/**
 * A short instruction we add to AI prompts so the AI adapts its EXPLANATIONS
 * to the student's style — WITHOUT copying their voice or doing their work.
 * Returns "" when there's no profile yet.
 */
export async function getStyleInstruction(): Promise<string> {
  const p = await prisma.writingProfile.findUnique({ where: { id: "me" } });
  if (!p || p.sampleCount === 0) return "";
  return (
    `The student writes in a ${p.tone.toLowerCase()} style at about a ` +
    `grade-${Math.round(p.readingLevel)} reading level. Match the READING LEVEL and ` +
    `warmth of your explanations to that, but do NOT imitate their personal voice ` +
    `or write any part of their assignment for them.`
  );
}
