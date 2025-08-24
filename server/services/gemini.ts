import { GoogleGenAI } from "@google/genai";
import { StandardizedTransaction, type StandardizedTransactionType } from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function parseCSVWithAI(csvContent: string, filename: string): Promise<StandardizedTransactionType[]> {
  try {
    const systemPrompt = `You are a financial data parsing expert. Parse the given CSV data from a bank statement and return standardized transaction data.

The CSV may have different column headers and formats depending on the bank. Common variations include:
- Date columns: "Trans Date", "Date", "Posted Date", etc.
- Description columns: "Description", "Payee", "Trans Details", etc.  
- Amount columns: "Amount", "Debit"/"Credit", "Withdrawal"/"Deposit", etc.

Return an array of JSON objects with exactly these fields:
- transactionDate: ISO date string (YYYY-MM-DD format)
- description: string (cleaned transaction description)
- amount: number (positive for deposits/credits, negative for debits/withdrawals)

Parse ALL transactions from the CSV. Infer the correct columns based on the data patterns.`;

    const userPrompt = `Parse this CSV file from ${filename}:

${csvContent}

Return standardized transaction data as JSON array.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              transactionDate: { type: "string" },
              description: { type: "string" },
              amount: { type: "number" },
            },
            required: ["transactionDate", "description", "amount"],
          },
        },
      },
      contents: userPrompt,
    });

    const rawJson = response.text;
    
    if (!rawJson) {
      throw new Error("Empty response from Gemini API");
    }

    const parsedData = JSON.parse(rawJson);
    
    // Validate the response against our schema
    const validatedTransactions = parsedData.map((item: any) => {
      return StandardizedTransaction.parse(item);
    });

    return validatedTransactions;

  } catch (error) {
    console.error(`Failed to parse CSV with AI for ${filename}:`, error);
    throw new Error(`AI parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
