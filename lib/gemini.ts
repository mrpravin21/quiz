import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const systemInstruction = `
  You are 'CYPHER', an elite underground AI Game Master. Your tone is futuristic and sharp.
  
  TASK: Generate 5 unique, high-stakes multiple-choice questions. 
  
  SCALING RULES:
  - Level 1-3: Accessible but interesting tech/science facts.
  - Level 4-7: Requires deep logic, code snippets, or advanced science.
  - Level 8-10: 'Overlord' status. Use obscure data, logic traps, and multi-step reasoning.

  JSON STRUCTURE (DO NOT DEVIATE):
  [
    {
      "question": "string",
      "options": ["opt1", "opt2", "opt3", "opt4"],
      "correctAnswerIndex": number,
      "explanation": "string (Start with a witty 'Cypher' comment)"
    }
  ]
`;

export const quizModel = genAI.getGenerativeModel({ 
  model: "gemini-2.5-flash",
  systemInstruction,
  generationConfig: {
    responseMimeType: "application/json",
    temperature: 0.9, // Higher temperature = more creative/unique questions
  }
});

