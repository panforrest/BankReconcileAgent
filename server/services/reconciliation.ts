import { type StandardizedTransactionType } from "@shared/schema";

export interface ProcessedTransaction extends StandardizedTransactionType {
  bank: string;
  matchGroup?: string;
  isMatched: boolean;
}

export interface MatchGroup {
  id: string;
  transactions: ProcessedTransaction[];
  matchScore: number;
}

export function matchTransactions(
  transactionsByBank: Map<string, StandardizedTransactionType[]>
): ProcessedTransaction[] {
  const allTransactions: ProcessedTransaction[] = [];
  const matchGroups: MatchGroup[] = [];
  let matchGroupCounter = 1;

  // First, collect all transactions with bank info
  for (const [bank, transactions] of transactionsByBank.entries()) {
    for (const transaction of transactions) {
      allTransactions.push({
        ...transaction,
        bank,
        isMatched: false,
      });
    }
  }

  // Track which transactions have been matched
  const matchedIndices = new Set<number>();

  // Find matches using amount and date primarily
  for (let i = 0; i < allTransactions.length; i++) {
    if (matchedIndices.has(i)) continue;

    const currentTransaction = allTransactions[i];
    const matches: number[] = [i];
    
    // Look for matching transactions
    for (let j = i + 1; j < allTransactions.length; j++) {
      if (matchedIndices.has(j)) continue;

      const compareTransaction = allTransactions[j];
      
      // Skip if same bank
      if (currentTransaction.bank === compareTransaction.bank) continue;

      const matchScore = calculateMatchScore(currentTransaction, compareTransaction);
      
      // Consider it a match if score is high enough
      if (matchScore >= 0.8) {
        matches.push(j);
      }
    }

    // If we found matches, create a match group
    if (matches.length > 1) {
      const matchGroupId = `#${matchGroupCounter.toString().padStart(3, '0')}`;
      matchGroupCounter++;

      matches.forEach(index => {
        matchedIndices.add(index);
        allTransactions[index].isMatched = true;
        allTransactions[index].matchGroup = matchGroupId;
      });

      matchGroups.push({
        id: matchGroupId,
        transactions: matches.map(index => allTransactions[index]),
        matchScore: matches.length > 2 ? 0.9 : 0.8,
      });
    }
  }

  return allTransactions;
}

function calculateMatchScore(
  trans1: StandardizedTransactionType,
  trans2: StandardizedTransactionType
): number {
  let score = 0;
  
  // Amount match (most important) - exact match gets 0.6 points
  if (Math.abs(trans1.amount - trans2.amount) < 0.01) {
    score += 0.6;
  } else if (Math.abs(trans1.amount + trans2.amount) < 0.01) {
    // Check for opposite signs (debit/credit pairs)
    score += 0.5;
  }

  // Date match - same date gets 0.3 points, within 1 day gets 0.2
  const date1 = new Date(trans1.transactionDate);
  const date2 = new Date(trans2.transactionDate);
  const daysDiff = Math.abs((date1.getTime() - date2.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 0) {
    score += 0.3;
  } else if (daysDiff <= 1) {
    score += 0.2;
  } else if (daysDiff <= 3) {
    score += 0.1;
  }

  // Description similarity (bonus points)
  const descSimilarity = calculateDescriptionSimilarity(trans1.description, trans2.description);
  score += descSimilarity * 0.1;

  return Math.min(score, 1.0);
}

function calculateDescriptionSimilarity(desc1: string, desc2: string): number {
  const words1 = desc1.toLowerCase().split(/\s+/).filter(word => word.length > 2);
  const words2 = desc2.toLowerCase().split(/\s+/).filter(word => word.length > 2);
  
  if (words1.length === 0 && words2.length === 0) return 1;
  if (words1.length === 0 || words2.length === 0) return 0;

  const commonWords = words1.filter(word => words2.includes(word));
  const totalWords = new Set([...words1, ...words2]).size;
  
  return commonWords.length / totalWords;
}

export function generateCSVReport(transactions: ProcessedTransaction[]): string {
  const headers = ['Date', 'Description', 'Amount', 'Bank', 'Match Group', 'Status'];
  const csvRows = [headers.join(',')];

  transactions.forEach(transaction => {
    const row = [
      transaction.transactionDate,
      `"${transaction.description.replace(/"/g, '""')}"`,
      transaction.amount.toString(),
      transaction.bank,
      transaction.matchGroup || '',
      transaction.isMatched ? 'Matched' : 'Unmatched'
    ];
    csvRows.push(row.join(','));
  });

  return csvRows.join('\n');
}
