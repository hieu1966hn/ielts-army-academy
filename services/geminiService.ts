
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { 
  WritingEvaluation, 
  SpeakingEvaluation, 
  ReadingTestContent, 
  WritingTestContent, 
  ListeningTestContent, 
  SpeakingTestContent 
} from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const modelId = "gemini-2.5-flash"; 

export const GeminiService = {
  // --- GENERATION SERVICES ---

  /**
   * Generates a Full Reading Test (3 Sections).
   */
  generateReadingTest: async (targetBand: number): Promise<ReadingTestContent> => {
    // We will generate simplified versions of 3 passages to fit within context window comfortably
    const difficulty = targetBand >= 7 ? "complex" : "moderate";
    
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        sections: {
          type: Type.ARRAY,
          items: {
             type: Type.OBJECT,
             properties: {
                id: { type: Type.NUMBER },
                title: { type: Type.STRING },
                passage: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.NUMBER },
                      text: { type: Type.STRING },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      correctAnswer: { type: Type.STRING }
                    },
                    required: ["id", "text", "options", "correctAnswer"]
                  }
                }
             },
             required: ["id", "title", "passage", "questions"]
          }
        }
      },
      required: ["id", "sections"]
    };

    const prompt = `
      Create an IELTS Academic Reading test with 3 distinct sections.
      Target Band Score: ${targetBand}.
      Style: Strictly follow Cambridge IELTS Academic standards (e.g., Cambridge 15-18).
      
      Section 1: Social survival/General interest (e.g., History of a product, Biography). ~400 words. 4 Questions.
      Section 2: Workplace/Training/Complex social issue. ~500 words. 4 Questions.
      Section 3: Academic/Scientific argument (e.g., Linguistics, Neurology, Environmental Engineering). Dense vocabulary. ~600 words. 4 Questions.
      
      Ensure each section has a 'passage' and 'questions'.
      The questions must be multiple choice for this app format.
      The text should be dense, academic, and challenging, matching the target band.
    `;

    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.7,
        },
      });

      const jsonText = response.text;
      if (!jsonText) throw new Error("No response from AI");
      return JSON.parse(jsonText) as ReadingTestContent;
    } catch (error) {
      console.error("Reading Generation Error:", error);
      throw error;
    }
  },

  /**
   * Generates a Writing Test (Task 1 & Task 2).
   */
  generateWritingTest: async (targetBand: number): Promise<WritingTestContent> => {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        tasks: {
           type: Type.ARRAY,
           items: {
             type: Type.OBJECT,
             properties: {
                id: { type: Type.NUMBER },
                type: { type: Type.STRING, enum: ["Task 1", "Task 2"] },
                prompt: { type: Type.STRING },
                minWords: { type: Type.NUMBER },
                chartData: {
                  type: Type.OBJECT,
                  description: "Only for Task 1. Data to render a chart.",
                  properties: {
                    type: { type: Type.STRING, enum: ["bar", "line"] },
                    title: { type: Type.STRING },
                    xAxisLabel: { type: Type.STRING },
                    yAxisLabel: { type: Type.STRING },
                    seriesKeys: { type: Type.ARRAY, items: { type: Type.STRING } },
                    data: { 
                      type: Type.ARRAY, 
                      items: { 
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING, description: "The label for the x-axis (e.g., Year '2010' or Category 'Men')" },
                          values: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              properties: {
                                key: { type: Type.STRING, description: "Must match one of the seriesKeys (e.g. 'USA')" },
                                value: { type: Type.NUMBER, description: "The numerical value" }
                              },
                              required: ["key", "value"]
                            }
                          }
                        },
                        required: ["name", "values"]
                      }, 
                      description: "Structured data points."
                    }
                  },
                  required: ["type", "title", "data", "seriesKeys", "xAxisLabel", "yAxisLabel"]
                }
             },
             required: ["id", "type", "prompt", "minWords"]
           }
        }
      },
      required: ["id", "tasks"]
    };

    const prompt = `
      Create a full IELTS Academic Writing test (Task 1 and Task 2).
      Target Band Score: ${targetBand}.
      Style: Cambridge IELTS Academic.

      Task 1: Data Interpretation.
      - Create a prompt describing a chart (Bar or Line).
      - IMPORANT: You MUST generate the 'chartData' object so we can render the visual graph. 
      - The 'data' array must follow the strict schema: 
        Example: [{"name": "2010", "values": [{"key": "USA", "value": 50}, {"key": "UK", "value": 40}]}]
      - The 'seriesKeys' would be ["USA", "UK"].
      - Topic examples: Population growth, Energy consumption, Student enrollment, Export numbers.

      Task 2: Discursive Essay.
      - A complex social or academic issue (e.g., Globalization, Technology in Education, Environmental Responsibility).
      - Prompt format: "Some people say X. Others say Y. Discuss both views and give your opinion."
      - No chartData for Task 2.
    `;

    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.8,
        },
      });

      const rawData = JSON.parse(response.text || "{}");

      if (rawData.tasks) {
        rawData.tasks.forEach((task: any) => {
          if (task.chartData && task.chartData.data) {
            task.chartData.data = task.chartData.data.map((item: any) => {
              const flatItem: any = { name: item.name };
              if (item.values && Array.isArray(item.values)) {
                item.values.forEach((v: any) => {
                  flatItem[v.key] = v.value;
                });
              }
              return flatItem;
            });
          }
        });
      }

      return rawData as WritingTestContent;
    } catch (error) {
      console.error("Writing Generation Error:", error);
      throw error;
    }
  },

  /**
   * Generates a Listening Test (4 Parts).
   */
  generateListeningTest: async (targetBand: number): Promise<ListeningTestContent> => {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        parts: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    id: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                    audioScript: { type: Type.STRING },
                    questions: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                id: { type: Type.NUMBER },
                                text: { type: Type.STRING },
                                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                correctAnswer: { type: Type.STRING }
                            },
                            required: ["id", "text", "options", "correctAnswer"]
                        }
                    }
                },
                required: ["id", "title", "audioScript", "questions"]
            }
        }
      },
      required: ["id", "parts"]
    };

    const prompt = `
      Create a full IELTS Listening test structure with 4 Parts.
      Target Band: ${targetBand}.
      Style: Cambridge IELTS.
      
      Part 1: Transactional conversation (e.g., Booking a hotel, joining a library). 2 Speakers.
      Part 2: Monologue in a social context (e.g., Tour guide explaining a facility, Radio talk about a local event).
      Part 3: Academic discussion (e.g., Two students and a tutor discussing an assignment). 3-4 Speakers.
      Part 4: Academic Lecture (Monologue). Dense, scientific or historical topic.
      
      For each part, provide a script (approx 250-300 words) and 4 multiple choice questions.
    `;

    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.7,
        },
      });

      return JSON.parse(response.text || "{}") as ListeningTestContent;
    } catch (error) {
      console.error("Listening Generation Error:", error);
      throw error;
    }
  },

  /**
   * Generates a Speaking Test (Parts 1, 2, 3).
   */
  generateSpeakingTest: async (targetBand: number): Promise<SpeakingTestContent> => {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        part1Questions: { type: Type.ARRAY, items: { type: Type.STRING } },
        part2Topic: { type: Type.STRING },
        part2CueCard: { type: Type.STRING },
        part3Questions: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["id", "part1Questions", "part2Topic", "part2CueCard", "part3Questions"]
    };

    const prompt = `
      Create a full IELTS Speaking test.
      Target Band: ${targetBand}.
      Style: Cambridge IELTS.
      
      Part 1: General questions about the candidate (e.g., Work/Study, Hometown, Hobbies, Weather, Daily Routine).
      Part 2: A Cue Card topic. Must include "You should say: ..." bullet points.
      Part 3: Abstract questions related to the Part 2 topic (Two-way discussion).
    `;

    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.9,
        },
      });

      return JSON.parse(response.text || "{}") as SpeakingTestContent;
    } catch (error) {
      console.error("Speaking Generation Error:", error);
      throw error;
    }
  },


  // --- GRADING SERVICES ---

  gradeWriting: async (prompt: string, userEssay: string): Promise<WritingEvaluation> => {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        bandScore: { type: Type.NUMBER, description: "The overall IELTS band score (0-9)" },
        feedbackSummary: { type: Type.STRING, description: "A concise summary of the essay's strengths and weaknesses" },
        criteriaScores: {
          type: Type.OBJECT,
          properties: {
            taskAchievement: { type: Type.NUMBER },
            coherenceCohesion: { type: Type.NUMBER },
            lexicalResource: { type: Type.NUMBER },
            grammaticalRange: { type: Type.NUMBER },
          },
          required: ["taskAchievement", "coherenceCohesion", "lexicalResource", "grammaticalRange"]
        },
        detailedImprovements: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "A list of specific, actionable tips to improve the essay."
        }
      },
      required: ["bandScore", "feedbackSummary", "criteriaScores", "detailedImprovements"]
    };

    const systemInstruction = `You are a strict, professional IELTS Examiner. 
    Evaluate the user's essay based on the provided prompt.
    Adhere strictly to the official IELTS public band descriptors.
    Be constructive but realistic with the scoring.`;

    const userContent = `
    Prompt: ${prompt}
    
    User Essay:
    ${userEssay}
    `;

    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: userContent,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.3, 
        },
      });

      const jsonText = response.text;
      if (!jsonText) throw new Error("No response from AI");

      return JSON.parse(jsonText) as WritingEvaluation;
    } catch (error) {
      console.error("Gemini Grading Error:", error);
      throw error;
    }
  },

  gradeSpeaking: async (
    topic: string, 
    audioData: { 
      part1?: { data: string, mimeType: string },
      part2: { data: string, mimeType: string },
      part3?: { data: string, mimeType: string }
    }
  ): Promise<SpeakingEvaluation> => {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        bandScore: { type: Type.NUMBER, description: "Overall IELTS Speaking Band Score (0-9)" },
        feedbackSummary: { type: Type.STRING, description: "General feedback on performance" },
        transcription: { type: Type.STRING, description: "Transcription of what the user said (mainly Part 2)" },
        criteriaScores: {
          type: Type.OBJECT,
          properties: {
            fluencyCoherence: { type: Type.NUMBER },
            lexicalResource: { type: Type.NUMBER },
            grammaticalRange: { type: Type.NUMBER },
            pronunciation: { type: Type.NUMBER },
          },
          required: ["fluencyCoherence", "lexicalResource", "grammaticalRange", "pronunciation"]
        },
        detailedImprovements: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Specific tips to improve speaking"
        },
        part1Feedback: { type: Type.STRING, description: "Specific feedback on Part 1 performance (if audio provided) or general advice." },
        part3Feedback: { type: Type.STRING, description: "Specific feedback on Part 3 performance (if audio provided) or general advice." },
        pronunciationGuide: {
          type: Type.ARRAY,
          description: "A list of 3-5 words from the user's speech that were mispronounced or difficult, with tips.",
          items: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              ipa: { type: Type.STRING, description: "IPA transcription of the correct pronunciation" },
              suggestion: { type: Type.STRING, description: "Tip on how to pronounce it better" }
            },
            required: ["word", "ipa", "suggestion"]
          }
        }
      },
      required: ["bandScore", "feedbackSummary", "transcription", "criteriaScores", "detailedImprovements", "part1Feedback", "part3Feedback", "pronunciationGuide"]
    };

    const systemInstruction = `You are a strict IELTS Speaking Examiner. 
    Evaluate the candidate's audio responses. You may receive audio for Part 1 (Introduction), Part 2 (Long Turn), and Part 3 (Discussion).
    Provide a comprehensive band score (0-9) based on Fluency, Lexical Resource, Grammar, and Pronunciation across all provided audio.
    Provide specific feedback for each part if audio is available.
    Identify any pronunciation errors and provide a guide.`;

    const contents: any[] = [];
    
    // Add Part 1 if available
    if (audioData.part1) {
      contents.push({ text: "Part 1 Recording (Introduction):" });
      contents.push({
        inlineData: {
          mimeType: audioData.part1.mimeType,
          data: audioData.part1.data.split(',')[1]
        }
      });
    }

    // Add Part 2 (Required)
    contents.push({ text: `Part 2 Recording (Topic: ${topic}):` });
    contents.push({
      inlineData: {
        mimeType: audioData.part2.mimeType,
        data: audioData.part2.data.split(',')[1]
      }
    });

    // Add Part 3 if available
    if (audioData.part3) {
       contents.push({ text: "Part 3 Recording (Discussion):" });
       contents.push({
        inlineData: {
          mimeType: audioData.part3.mimeType,
          data: audioData.part3.data.split(',')[1]
        }
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: { parts: contents },
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          responseSchema: responseSchema,
          temperature: 0.4,
        },
      });

      const jsonText = response.text;
      if (!jsonText) throw new Error("No response from AI");

      return JSON.parse(jsonText) as SpeakingEvaluation;
    } catch (error) {
      console.error("Speaking Grading Error:", error);
      throw error;
    }
  },

  explainReadingAnswer: async (passage: string, question: string, correctAnswer: string): Promise<string> => {
    // ... (existing implementation or simple one)
    const prompt = `Passage: ${passage}\nQuestion: ${question}\nCorrect Answer: ${correctAnswer}\nExplain why this is the correct answer in 1-2 sentences.`;
    const response = await ai.models.generateContent({
        model: modelId,
        contents: prompt
    });
    return response.text || "Explanation not available.";
  }
};
