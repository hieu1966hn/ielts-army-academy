
export type Language = 'en' | 'vi';

export enum TestType {
  READING = 'READING',
  WRITING = 'WRITING',
  SPEAKING = 'SPEAKING',
  LISTENING = 'LISTENING'
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string; // Added phone number
  targetBand: number;
}

export interface TestResult {
  id: string;
  date: string;
  type: TestType;
  subType?: string; // e.g., "Task 1", "Part 2"
  score: number; // Band score or Raw score
  maxScore?: number; // Total questions for Reading/Listening
  feedback?: string;
  // New fields for saving content
  userAnswers?: Record<number, string>; // Reading/Listening answers
  userEssay?: string; // Writing essay
  resultsHidden?: boolean; // Flag to hide results from student
  
  // --- THÊM CÁC TRƯỜNG NÀY ---
  userName?: string;
  email?: string;
  phone?: string;
  targetBand?: number;  
}

export interface Question {
  id: number;
  text: string;
  options?: string[];
  correctAnswer: string;
}

// Reading: 3 Sections
export interface ReadingSection {
  id: number;
  title: string;
  passage: string;
  questions: Question[];
}

export interface ReadingTestContent {
  id: string;
  sections: ReadingSection[];
}

// Writing: Task 1 and Task 2
export interface ChartData {
  type: 'bar' | 'line';
  title: string;
  xAxisLabel: string;
  yAxisLabel: string;
  data: Array<{ name: string; [key: string]: string | number }>;
  seriesKeys: string[]; // e.g. ["Men", "Women"] or ["2010", "2020"]
}

export interface WritingTask {
  id: number;
  type: 'Task 1' | 'Task 2';
  prompt: string;
  minWords: number;
  chartData?: ChartData; // Optional, specifically for Task 1
}

export interface WritingTestContent {
  id: string;
  tasks: WritingTask[];
}

// Listening: 4 Parts
export interface ListeningPart {
  id: number;
  title: string;
  audioScript: string;
  questions: Question[];
}

export interface ListeningTestContent {
  id: string;
  parts: ListeningPart[];
}

// Speaking: 3 Parts
export interface SpeakingTestContent {
  id: string;
  part1Questions: string[];
  part2Topic: string;
  part2CueCard: string;
  part3Questions: string[];
}

export interface WritingEvaluation {
  bandScore: number;
  feedbackSummary: string;
  criteriaScores: {
    taskAchievement: number;
    coherenceCohesion: number;
    lexicalResource: number;
    grammaticalRange: number;
  };
  detailedImprovements: string[];
}

export interface PronunciationTip {
  word: string;
  ipa: string;
  suggestion: string;
}

export interface SpeakingEvaluation {
  bandScore: number;
  feedbackSummary: string;
  criteriaScores: {
    fluencyCoherence: number;
    lexicalResource: number;
    grammaticalRange: number;
    pronunciation: number;
  };
  transcription: string;
  detailedImprovements: string[];
  part1Feedback?: string;
  part3Feedback?: string;
  pronunciationGuide?: PronunciationTip[];
}
