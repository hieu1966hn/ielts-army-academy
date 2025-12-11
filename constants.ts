
import { ReadingTestContent, WritingTestContent, ListeningTestContent, SpeakingTestContent } from './types';

export const IELTS_TIPS = [
  "In Reading, don't spend too long on one question. If you're stuck, move on and come back later.",
  "For Listening, read the questions *before* the audio starts to predict the answers.",
  "In Writing Task 2, make sure to address *all* parts of the prompt to avoid losing Task Response points.",
  "In Speaking, it's okay to hesitate briefly, but try to use fillers like 'Let me see...' instead of silence.",
  "Synonyms are key in Reading and Listening. The text often uses different words than the questions.",
  "For Writing Task 1, never give your opinion. Stick strictly to the factual data presented.",
  "Practice speaking English daily, even if it's just talking to yourself about your day.",
  "Check your spelling! In Listening and Writing, incorrect spelling counts as a wrong answer.",
  "In Speaking Part 3, try to give extended answers with examples and reasons.",
  "Manage your time in Writing: 20 minutes for Task 1 and 40 minutes for Task 2.",
  "For Reading True/False/Not Given, remember: 'Not Given' means the information is neither confirmed nor contradicted.",
  "In Speaking Part 2, use the 1-minute preparation time to write down keywords, not full sentences.",
  "Vary your vocabulary. Repeating the same word (e.g., 'good', 'bad') limits your Lexical Resource score.",
  "In Listening Part 4, the audio is a continuous monologue. Don't lose focus!",
  "Use a range of linking words (however, therefore, consequently) to improve Coherence and Cohesion.",
  "In Writing, ensure your handwriting is legible. If the examiner can't read it, they can't mark it.",
  "For Listening maps/diagrams, look for landmarks and starting points before the audio begins.",
  "In Speaking, don't worry about your accent. Focus on clarity, stress, and intonation."
];

export const MOCK_READING_TEST: ReadingTestContent = {
  id: 'read-001',
  sections: [
    {
      id: 1,
      title: 'Passage 1: The Future of Urban Planning',
      passage: `As urbanization continues to accelerate globally, the concept of the "Smart City" has emerged as a beacon of hope for sustainable development... (Passage 1 Text)`,
      questions: [
        {
          id: 1,
          text: "What is the primary goal of Smart Cities?",
          options: ["To increase traffic", "Sustainable development", "To reduce population", "None of the above"],
          correctAnswer: "Sustainable development"
        }
      ]
    }
  ]
};
