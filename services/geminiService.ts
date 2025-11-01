import { GoogleGenAI, Modality, Part, Type } from "@google/genai";
import { ImageFile } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const describeImageStyle = async (image: ImageFile): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { text: "Describe the visual style of this image in detail. Focus on lighting, color palette, composition, mood, and any distinct textures or photographic techniques. Be descriptive and evocative, as if explaining the style to an artist who will recreate it." },
          { inlineData: { data: image.base64, mimeType: image.mimeType } }
        ]
      },
    });
    return response.text;
  } catch (error) {
    console.error("Error in describeImageStyle:", error);
    throw new Error("Failed to get image description from AI.");
  }
};

export const generateCreativePrompt = async (productImages: ImageFile[], referenceImages: ImageFile[]): Promise<string> => {
  try {
    const imageParts: Part[] = productImages.map(img => ({
      inlineData: { data: img.base64, mimeType: img.mimeType }
    }));

    const referenceImageParts: Part[] = referenceImages.map(img => ({
        inlineData: { data: img.base64, mimeType: img.mimeType }
    }));
    
    let promptText = `Based on the following product images, generate a creative and descriptive prompt for an AI image generator. The prompt should request 4 varied, high-quality product photos. The generated prompt should be a single paragraph. For example: "Generate 4 varied product photos. Two on a clean white background showing only the product from different angles, one in a lifestyle setting on a marble countertop next to a plant, and one being held by a person with clean, neutral-toned clothing."`;
    
    if (referenceImages.length > 0) {
        promptText += ` Also, take inspiration from the style of the provided reference images.`
    }

    const contents = {
        parts: [
          { text: promptText },
          ...imageParts,
          ...referenceImageParts
        ]
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
    });
    
    return response.text.trim();
  } catch (error) {
    console.error("Error in generateCreativePrompt:", error);
    throw new Error("Failed to generate a creative prompt from AI.");
  }
};

export const generateIndividualPrompts = async (mainPrompt: string, numImages: number): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [{ 
          text: `The user wants to generate ${numImages} product photos. Their overall instruction is: "${mainPrompt}". 
          
          Your task is to break this down into ${numImages} separate, specific, and detailed prompts. Each prompt should be for a single image. 
          
          For example, if the user asks for "2 on white background, 2 with a model", you should generate four distinct prompts like:
          1. "A studio shot of the product on a seamless, pure white background."
          2. "A different angle of the product, isolated on a clean white background."
          3. "A lifestyle photo showing a person wearing the product in a well-lit, natural setting."
          4. "A close-up shot focusing on the product as worn by a person, with the background softly blurred."

          Return a JSON object with a single key "prompts" which is an array of exactly ${numImages} strings.`
        }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            prompts: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
                description: "A specific and detailed prompt for generating a single image."
              }
            }
          }
        }
      }
    });

    const jsonText = response.text.trim();
    const parsed = JSON.parse(jsonText);
    
    if (parsed.prompts && Array.isArray(parsed.prompts) && parsed.prompts.length === numImages) {
        return parsed.prompts;
    }
    
    throw new Error("AI did not return the expected array of prompts.");

  } catch (error) {
    console.error("Error in generateIndividualPrompts:", error);
    console.warn("Falling back to simple prompt splitting.");
    return Array(numImages).fill(mainPrompt);
  }
};


export const generateStyledImage = async (prompt: string, productImages: ImageFile[]): Promise<string> => {
  try {
    const imageParts: Part[] = productImages.map(img => ({
      inlineData: {
        data: img.base64,
        mimeType: img.mimeType,
      },
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { text: prompt },
          ...imageParts
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image was generated by the API.");
  } catch (error) {
    console.error("Error in generateStyledImage:", error);
    throw new Error("Failed to generate image with AI.");
  }
};
