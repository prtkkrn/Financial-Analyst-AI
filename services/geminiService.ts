
import { GoogleGenAI, Type } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// Define the structure for a key financial metric
export interface KeyMetric {
    label: string;
    value: string;
    context?: string;
}

// Define the structure for the complete AI analysis response
export interface AnalysisResponse {
    summary: string;
    keyMetrics: KeyMetric[];
    sentiment: "Positive" | "Negative" | "Neutral";
    confidenceScore: number;
}

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        summary: { type: Type.STRING, description: "A concise, one or two-sentence summary of the answer." },
        keyMetrics: {
            type: Type.ARRAY,
            description: "An array of 1-3 key financial figures or data points relevant to the user's question.",
            items: {
                type: Type.OBJECT,
                properties: {
                    label: { type: Type.STRING, description: "The name of the metric (e.g., 'Net Income Q3 2023')." },
                    value: { type: Type.STRING, description: "The value of the metric (e.g., '$1.2 Billion')." },
                    context: { type: Type.STRING, description: "A brief explanation of the metric's significance or how it was derived." }
                },
                required: ["label", "value"]
            }
        },
        sentiment: {
            type: Type.STRING,
            enum: ["Positive", "Negative", "Neutral"],
            description: "The overall sentiment of the findings."
        },
        confidenceScore: {
            type: Type.NUMBER,
            description: "A score from 0.0 to 1.0 indicating the AI's confidence that the answer is found directly in the text."
        }
    },
    required: ["summary", "keyMetrics", "sentiment", "confidenceScore"]
};


/**
 * Analyzes a financial statement based on a user's question.
 * @param statement The full text of the financial statement.
 * @param question The user's question about the statement.
 * @returns The AI's analysis as a JSON string.
 */
export const analyzeFinancialStatement = async (statement: string, question: string): Promise<string> => {
    
    const systemInstruction = `You are a world-class financial analyst AI. Your sole purpose is to meticulously analyze the provided financial statement and answer the user's question based *only* on the information contained within that document.

    You **MUST** return your answer in a valid JSON format that adheres to the provided schema.

    **Rules:**
    1.  Base your answer strictly on the text provided in the "FINANCIAL STATEMENT" section.
    2.  Do not invent, infer, or use any external knowledge.
    3.  If the answer cannot be found, populate the JSON with a summary stating that, set sentiment to "Neutral", confidence to 0.0, and provide an empty array for keyMetrics.
    4.  The 'confidenceScore' should reflect how directly the answer is stated in the text. 1.0 means it's explicitly written, 0.5 means it's inferred from multiple points, and less than 0.3 if it's a very weak inference.
    5.  Extract the most relevant numerical data points for 'keyMetrics'.`;

    const prompt = `
FINANCIAL STATEMENT:
---
${statement}
---

USER'S QUESTION:
---
${question}
---
`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
                temperature: 0.1, 
                topP: 0.9,
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            }
        });
        
        if (response.text) {
             return response.text;
        } else {
             throw new Error("Received an empty response from the AI.");
        }

    } catch (error) {
        console.error("Gemini API call failed:", error);
        throw new Error("Failed to get analysis from the AI model.");
    }
};
