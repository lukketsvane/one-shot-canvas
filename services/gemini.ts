import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GeneratedPlan } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-3-pro-preview';

// Helper to parse Data URL
const parseDataUrl = (dataUrl: string) => {
  try {
    const [header, base64Data] = dataUrl.split(',');
    // If no comma, assume it's raw base64, default to png
    if (!base64Data) return { mimeType: 'image/png', data: header };
    
    const mimeMatch = header.match(/:(.*?);/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
    
    return { mimeType, data: base64Data };
  } catch (e) {
    return { mimeType: 'image/png', data: dataUrl };
  }
};

/**
 * Step 1: PLAN
 * Analyzes the user's request and generates a conceptual plan.
 */
export const generatePlan = async (prompt: string, imageBase64?: string): Promise<GeneratedPlan> => {
  const parts: any[] = [];
  
  if (imageBase64) {
    const { mimeType, data } = parseDataUrl(imageBase64);
    parts.push({
      inlineData: {
        mimeType,
        data
      }
    });
  }
  
  parts.push({
    text: `You are an expert product designer and architect.
    Analyze the following request (and image if provided) to build a unique, one-shot mobile web app.
    
    Goal: Create a plan for a "one-shot" functional web application that runs in a single HTML file.
    Constraint: The app must be visually stunning, high-contrast, mobile-first, and fully functional.
    
    Return a structured plan with:
    1. Concept (A creative name and one-sentence core loop).
    2. UI Strategy (How it looks - e.g., "Neo-brutalist", "Soft UI", "Particles").
    3. Technical Stack (Confirmation of using React/Tailwind/Canvas via CDN).
    
    Request: ${prompt}`
  });

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      concept: { type: Type.STRING },
      uiStrategy: { type: Type.STRING },
      technicalStack: { type: Type.STRING },
    },
    required: ["concept", "uiStrategy", "technicalStack"]
  };

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      systemInstruction: "You are a visionary software architect. You prefer novel, artistic, and highly interactive web experiences."
    }
  });

  const text = response.text;
  if (!text) throw new Error("No plan generated");
  
  return JSON.parse(text) as GeneratedPlan;
};

/**
 * Step 2: EXECUTE
 * Generates the actual single-file HTML code based on the plan.
 */
export const generateAppCode = async (plan: GeneratedPlan, originalPrompt: string, imageBase64?: string): Promise<string> => {
  const parts: any[] = [];
  
  if (imageBase64) {
    const { mimeType, data } = parseDataUrl(imageBase64);
    parts.push({
      inlineData: {
        mimeType,
        data
      }
    });
  }

  const prompt = `
  EXECUTE THE PLAN.
  
  PLAN DETAILS:
  Concept: ${plan.concept}
  UI Strategy: ${plan.uiStrategy}
  Tech Stack: ${plan.technicalStack}
  Original Request: ${originalPrompt}
  
  TASK:
  Write a SINGLE FILE HTML application.
  
  REQUIREMENTS:
  - MUST be a single valid HTML file.
  - MUST use Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>).
  - MUST use React 18 and ReactDOM 18 via CDN (unpkg or similar).
  - MUST use Babel standalone to parse JSX in the browser.
  - The script type must be "text/babel".
  - The UI must be high-contrast, mobile-optimized, and aesthetically pleasing.
  - NO external CSS files. All styles via Tailwind classes.
  - If using icons, use an SVG icon library string or simple SVG paths inline. DO NOT use external icon fonts that might fail.
  - The app should handle touch events gracefully.
  - IT MUST BE FULLY FUNCTIONAL.
  
  Output ONLY the raw HTML code. Do not wrap in markdown code blocks.
  `;

  parts.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: { parts },
    config: {
        // High budget for complex coding
       thinkingConfig: { thinkingBudget: 2048 } 
    }
  });

  let code = response.text;
  
  if (!code) throw new Error("No code generated");

  // Clean up markdown code blocks if present (common model artifact)
  code = code.replace(/```html/g, '').replace(/```/g, '');
  
  return code;
};
