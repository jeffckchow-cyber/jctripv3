
import { GoogleGenAI, Type } from "@google/genai";

// We create the instance inside each function to ensure it uses 
// the latest process.env.API_KEY available in the environment.

export const getCityWeather = async (city: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `What is the current temperature in ${city}? Return only a JSON object with 'temp' (number in Celsius) and 'condition' (short string).`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            temp: { type: Type.NUMBER },
            condition: { type: Type.STRING }
          },
          required: ["temp"]
        }
      }
    });
    return JSON.parse(response.text || '{"temp": 20, "condition": "Sunny"}');
  } catch (e) {
    console.error("Weather Fetch Error:", e);
    return { temp: 22, condition: "Partly Cloudy" }; // Fallback
  }
};

export const analyzeTravelDocument = async (base64Data: string, mimeType: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const data = base64Data.split(',')[1];
  
  const filePart = {
    inlineData: {
      mimeType: mimeType,
      data: data,
    },
  };
  
  const promptPart = {
    text: `Extract travel information from this document. Identify if it is a Flight ticket/confirmation, Hotel booking, Activity/Event, or Expense receipt.
    
    For Flights: extract flightNo, departure location, arrival location, departureTime (ISO datetime string), and arrivalTime (ISO datetime string).
    For Hotels: extract name (title), address (location), checkIn (startTime ISO datetime), checkOut (endTime ISO datetime).
    For Expenses: extract merchant (title), total amount (amount as number), and date (startTime ISO date).
    For General Events: extract title, location, and startTime (ISO datetime).
    
    Return a list in JSON format only.`
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts: [filePart, promptPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              startTime: { type: Type.STRING, description: "ISO datetime format like 2026-05-15T20:00" },
              endTime: { type: Type.STRING, description: "ISO datetime format for arrival or checkout" },
              location: { type: Type.STRING, description: "Departure city or hotel address" },
              locationEnd: { type: Type.STRING, description: "Arrival city" },
              notes: { type: Type.STRING },
              category: { type: Type.STRING, description: "FLIGHT, STAY, ACTIVITY, or EXPENSE" },
              amount: { type: Type.NUMBER, description: "Numeric value of expense" },
              flightNo: { type: Type.STRING },
              labels: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING }
                  }
                }
              }
            },
            required: ["title"]
          }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  } catch (e) {
    console.error("Document Analysis Error:", e);
    throw e;
  }
};
