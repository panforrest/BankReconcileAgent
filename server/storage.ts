import { type User, type InsertUser, type Transaction, type InsertTransaction, type ReconciliationSession, type InsertReconciliationSession } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransactionsBySessionId(sessionId: string): Promise<Transaction[]>;
  createReconciliationSession(session: InsertReconciliationSession): Promise<ReconciliationSession>;
  getReconciliationSession(id: string): Promise<ReconciliationSession | undefined>;
  storeSessionTransactions(sessionId: string, transactions: any[]): Promise<void>;
  getSessionTransactions(sessionId: string): Promise<any[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private transactions: Map<string, Transaction>;
  private reconciliationSessions: Map<string, ReconciliationSession>;
  private sessionTransactions: Map<string, any[]>;

  constructor() {
    this.users = new Map();
    this.transactions = new Map();
    this.reconciliationSessions = new Map();
    this.sessionTransactions = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const id = randomUUID();
    const transaction: Transaction = { 
      ...insertTransaction, 
      id,
      createdAt: new Date(),
    };
    this.transactions.set(id, transaction);
    return transaction;
  }

  async getTransactionsBySessionId(sessionId: string): Promise<Transaction[]> {
    return Array.from(this.transactions.values()).filter(
      transaction => transaction.matchGroup?.includes(sessionId.slice(-8)) || 
      transaction.createdAt && Math.abs(new Date().getTime() - transaction.createdAt.getTime()) < 3600000 // Last hour
    );
  }

  async createReconciliationSession(insertSession: InsertReconciliationSession): Promise<ReconciliationSession> {
    const id = randomUUID();
    const session: ReconciliationSession = {
      ...insertSession,
      id,
      createdAt: new Date(),
    };
    this.reconciliationSessions.set(id, session);
    return session;
  }

  async getReconciliationSession(id: string): Promise<ReconciliationSession | undefined> {
    return this.reconciliationSessions.get(id);
  }

  async storeSessionTransactions(sessionId: string, transactions: any[]): Promise<void> {
    this.sessionTransactions.set(sessionId, transactions);
  }

  async getSessionTransactions(sessionId: string): Promise<any[]> {
    return this.sessionTransactions.get(sessionId) || [];
  }
}

export const storage = new MemStorage();
