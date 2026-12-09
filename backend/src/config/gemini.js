import { GoogleGenAI } from "@google/genai";

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

/**
 * Check whether a Gemini API key is configured in backend/.env.
 */
export const isGeminiConfigured = () => {
  return Boolean((process.env.GEMINI_API_KEY || "").trim());
};

/**
 * Request structured JSON output from Google Gemini using the official @google/genai SDK.
 * Keeps GEMINI_API_KEY strictly on the backend.
 */
export const generateJsonWithGemini = async ({
  systemInstruction,
  prompt,
  model = DEFAULT_GEMINI_MODEL
}) => {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in backend/.env.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      temperature: 0.3
    }
  });

  const rawText = (response?.text || "").trim();
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  // Strip optional markdown code fences if present before parsing JSON
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned);
};
