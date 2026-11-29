import {GoogleGenAI , Type} from "@google/genai";
import {throwError} from "./errorManager.js";


class GeminiAI{
    constructor() {
        this.gemini = new GoogleGenAI({
            enterprise: false,
            apiVersion: "v1",
            apiKey: process.env.GEMINI_API_KEY
        })
    }

    async evaluateTracksTags(songs, allowedTags){
        allowedTags = Object.values(allowedTags.flat());

        const prompt = `
Jesteś klasyfikatorem muzycznym. Dla każdej piosenki z poniższej listy określ jej klimat i wybierz do 4 najbardziej pasujących tagów.

Zasady:
1. Wybieraj WYŁĄCZNIE tagi z tej listy: ${JSON.stringify(allowedTags)}.
2. Jeśli NIE ZNASZ danej piosenki i nie masz pewności co do jej brzmienia ani klimatu, NIE ZGADUJ — zwróć dla niej pustą tablicę tagów: [].
3. Jeśli znasz piosenkę, wybierz od 2 do 4 pasujących tagów bez duplikatów.
4. Zwróć wyłącznie poprawną tablicę JSON obiektów w formacie: [{"id": "id_piosenki", "tags": [...]}].

Lista piosenek:
${JSON.stringify(songs.map(s => ({
            id: s.id,
            title: s.name,
            artists: Array.isArray(s.artists) ? s.artists.map(a => a.name) : s.artists
        })))}
`;


        const response = await this.gemini.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                thinkingConfig: { thinkingBudget: 0 },
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            id: { type: Type.STRING },
                            tags: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.STRING,
                                    enum: allowedTags
                                }
                            }
                        },
                        required: ["id", "tags"]
                    }
                }
            }
        }).catch(err => throwError("problem with gemini ai", 500));

        return JSON.parse(response.text);
    }
}

const gemini = new GeminiAI();

export default gemini;