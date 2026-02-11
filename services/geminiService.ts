import { GoogleGenAI } from "@google/genai";

export const generateFamilyMemberImage = async (prompt: string, referenceImageBase64?: string): Promise<string | null> => {
  if (!process.env.API_KEY) {
    console.error("API_KEY is missing. Please set it in your environment.");
    return null;
  }
  
  // Always create a new instance to ensure the latest API key is used
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const parts: any[] = [];
    
    // If we have a reference image, add it first (multimodal prompt)
    if (referenceImageBase64) {
      // Extract base64 data and mime type from data URL
      // data:image/png;base64,.....
      const matches = referenceImageBase64.match(/^data:(.+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        parts.push({
          inlineData: {
            mimeType: matches[1],
            data: matches[2]
          }
        });
      }
    }

    // Add the text prompt
    parts.push({ text: prompt });

    // Using gemini-2.5-flash-image as the default general image generation model
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: parts
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1"
          // imageSize is not supported for gemini-2.5-flash-image
        }
      }
    });

    // Check for inline data (base64)
    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData && part.inlineData.data) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
    }
    
    return null;
  } catch (error) {
    console.error("Error generating image:", error);
    return null;
  }
};