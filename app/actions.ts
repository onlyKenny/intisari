'use server';

import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = 'AIzaSyBk4HdUXNjpbiyQXFD8prkBaIEdPfPnqTI';
const genAI = new GoogleGenerativeAI(API_KEY);

export async function processAudio(formData: FormData) {
  try {
    const audioFile = formData.get('audio') as File;
    if (!audioFile) {
      throw new Error('No audio file provided');
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString('base64');

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `
      Please perform the following tasks on the provided audio:
      1. Transcribe the audio exactly as spoken (in Indonesian).
      2. Generate a short, relevant title for the note (in Indonesian).
      3. Provide a concise summary of the content in Indonesian.
      4. Translate the summary into English and Mandarin Chinese.
      
      Return the response in the following JSON format:
      {
        "title": "The generated title...",
        "transcript": "The full transcription text...",
        "summary": "The concise summary in Indonesian...",
        "translations": {
          "en": "Summary in English...",
          "id": "Summary in Indonesian...",
          "zh": "Summary in Mandarin Chinese..."
        }
      }
      Do not include any markdown formatting like \`\`\`json or \`\`\`. Just the raw JSON string.
    `;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: audioFile.type || 'audio/webm',
          data: base64Audio
        }
      }
    ]);

    const responseText = result.response.text();
    console.log('Gemini Response:', responseText);

    // Clean up potential markdown code blocks if Gemini adds them despite instructions
    const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

    try {
      return JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('JSON Parse Error:', parseError);
      console.error('Raw Text:', responseText);
      // Fallback if JSON parsing fails but we have text
      return {
        transcript: responseText,
        summary: "Could not generate structured summary."
      };
    }
  } catch (error: any) {
    console.error('Error processing audio:', error);
    // Return the actual error message for debugging
    throw new Error(`Failed to process audio: ${error.message || error}`);
  }
}
