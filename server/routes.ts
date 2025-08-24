import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { parseCSVWithAI } from "./services/gemini";
import { matchTransactions, generateCSVReport, type ProcessedTransaction } from "./services/reconciliation";
import { type StandardizedTransactionType } from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Upload and process CSV files
  app.post("/api/upload", upload.array('csvFiles', 10), async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ message: "No CSV files uploaded" });
      }

      // Parse each CSV file with AI
      const transactionsByBank = new Map<string, StandardizedTransactionType[]>();
      
      for (const file of files) {
        try {
          const csvContent = file.buffer.toString('utf-8');
          const bankName = extractBankName(file.originalname);
          
          const standardizedTransactions = await parseCSVWithAI(csvContent, file.originalname);
          transactionsByBank.set(bankName, standardizedTransactions);
          
        } catch (error) {
          console.error(`Error processing file ${file.originalname}:`, error);
          return res.status(400).json({ 
            message: `Failed to process ${file.originalname}: ${error instanceof Error ? error.message : 'Unknown error'}` 
          });
        }
      }

      // Match transactions across banks
      const processedTransactions = matchTransactions(transactionsByBank);
      
      // Calculate summary statistics
      const totalTransactions = processedTransactions.length;
      const matchedTransactions = processedTransactions.filter(t => t.isMatched).length;
      const unmatchedTransactions = totalTransactions - matchedTransactions;
      const bankCount = new Set(processedTransactions.map(t => t.bank)).size;

      // Create reconciliation session
      const session = await storage.createReconciliationSession({
        totalTransactions: totalTransactions.toString(),
        matchedTransactions: matchedTransactions.toString(),
        unmatchedTransactions: unmatchedTransactions.toString(),
        bankCount: bankCount.toString(),
      });

      // Store processed transactions for this session
      console.log(`Storing ${processedTransactions.length} transactions for session ${session.id}`);
      await storage.storeSessionTransactions(session.id, processedTransactions);

      // Format response for frontend
      const result = {
        summary: {
          totalTransactions,
          matchedTransactions,
          unmatchedTransactions,
          bankCount,
        },
        transactions: processedTransactions.map(t => ({
          id: `${t.bank}-${t.transactionDate}-${t.amount}`,
          transactionDate: t.transactionDate,
          description: t.description,
          amount: formatAmount(t.amount),
          bank: t.bank,
          matchGroup: t.matchGroup || null,
          isMatched: t.isMatched,
        })),
        sessionId: session.id,
      };

      res.json(result);

    } catch (error) {
      console.error('Upload processing error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Internal server error during processing" 
      });
    }
  });

  // Download reconciled CSV
  app.get("/api/download/:sessionId", async (req, res) => {
    try {
      const { sessionId } = req.params;
      
      // Fetch the actual processed transactions for this session
      console.log(`Fetching transactions for session ${sessionId}`);
      const processedTransactions = await storage.getSessionTransactions(sessionId);
      console.log(`Found ${processedTransactions.length} transactions for session ${sessionId}`);
      
      if (processedTransactions.length === 0) {
        return res.status(404).json({ message: "No transaction data found for this session" });
      }

      // Generate CSV using the reconciliation service function
      const csvContent = generateCSVReport(processedTransactions);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="reconciled_transactions.csv"');
      res.send(csvContent);

    } catch (error) {
      console.error('Download error:', error);
      res.status(500).json({ message: "Failed to generate CSV download" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

function extractBankName(filename: string): string {
  const name = filename.toLowerCase().replace('.csv', '');
  
  if (name.includes('chase')) return 'Chase';
  if (name.includes('citi')) return 'Citi';
  if (name.includes('wells') || name.includes('fargo')) return 'Wells Fargo';
  if (name.includes('bank')) return 'Bank of America';
  
  // Default to filename without extension
  return filename.replace('.csv', '').replace(/[^a-zA-Z0-9\s]/g, '').trim();
}

function formatAmount(amount: number): string {
  const sign = amount >= 0 ? '+' : '';
  return `${sign}$${Math.abs(amount).toFixed(2)}`;
}
