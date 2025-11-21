'use server';

import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = 'AIzaSyBk4HdUXNjpbiyQXFD8prkBaIEdPfPnqTI';
const genAI = new GoogleGenerativeAI(API_KEY);

export async function regenerateSummary(transcript: string) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `
      Based on the following transcript, please provide a concise summary and translations.
      
      Transcript:
      "${transcript}"

      Tasks:
      1. Provide a concise summary of the content in Indonesian.
      2. Translate the summary into English and Mandarin Chinese.
      
      Return the response in the following JSON format:
      {
        "summary": "The concise summary in Indonesian...",
        "translations": {
          "en": "Summary in English...",
          "id": "Summary in Indonesian...",
          "zh": "Summary in Mandarin Chinese..."
        }
      }
      Do not include any markdown formatting like \`\`\`json or \`\`\`. Just the raw JSON string.
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

    return JSON.parse(cleanedText);
  } catch (error: any) {
    console.error('Error regenerating summary:', error);
    throw new Error(`Failed to regenerate summary: ${error.message || error}`);
  }
}
