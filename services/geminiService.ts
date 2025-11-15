import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

function escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
}

export async function generateSpeech(
  text: string,
  voiceName: string,
  speakingRate: number,
  pitch: number
): Promise<string> {
  try {
    const escapedText = escapeXml(text);
    const ratePercent = Math.round(speakingRate * 100);
    const pitchString = `${pitch >= 0 ? '+' : ''}${pitch.toFixed(1)}st`;

    const ssmlText = `<speak><prosody rate="${ratePercent}%" pitch="${pitchString}">${escapedText}</prosody></speak>`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: ssmlText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!audioData) {
      throw new Error("No audio data received from the API.");
    }

    return audioData;
  } catch (error) {
    console.error("Error generating speech:", error);
    if (error instanceof Error) {
        throw new Error(`Gemini API Error: ${error.message}`);
    }
    throw new Error("An unexpected error occurred while generating speech.");
  }
}