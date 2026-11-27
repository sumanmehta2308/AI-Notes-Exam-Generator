import { GoogleGenerativeAI } from "@google/generative-ai";

let model;

const getGeminiModel = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY configuration.");
  }

  if (!model) {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.4,
        maxOutputTokens: 4096,
      },
    });
  }

  return model;
};

export const generateGeminiResponse = async (prompt) => {
  try {
    const result = await getGeminiModel().generateContent(prompt);
    const response = result.response;
    const text = response.text();

    if (!text) {
      throw new Error("Empty response returned from Gemini.");
    }

    return text;
  } catch (error) {
    throw new Error(`Gemini SDK error: ${error.message}`);
  }
};
