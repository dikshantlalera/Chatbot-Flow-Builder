import { db } from "./db";

import {
  flows,
  googleAccounts,
  whatsappFlows,
  whatsappContacts,
  type InsertFlow,
  type Flow,
  type InsertGoogleAccount,
  type GoogleAccount,
  type InsertWhatsAppFlow,
  type WhatsAppFlow,
  type WhatsAppContact,
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getFlows(): Promise<Flow[]>;
  getFlow(id: string): Promise<Flow | undefined>;
  createFlow(flow: InsertFlow): Promise<Flow>;
  updateFlow(id: string, flow: Partial<InsertFlow>): Promise<Flow>;
  deleteFlow(id: string): Promise<void>;

  // Google Account Methods
  getGoogleAccount(email: string): Promise<GoogleAccount | undefined>;
  createOrUpdateGoogleAccount(account: InsertGoogleAccount): Promise<GoogleAccount>;

  // WhatsApp Flow Methods
  getWhatsAppFlows(): Promise<WhatsAppFlow[]>;
  getWhatsAppFlow(id: string): Promise<WhatsAppFlow | undefined>;
  createWhatsAppFlow(flow: InsertWhatsAppFlow): Promise<WhatsAppFlow>;
  updateWhatsAppFlow(id: string, flow: Partial<InsertWhatsAppFlow>): Promise<WhatsAppFlow>;
  deleteWhatsAppFlow(id: string): Promise<void>;

  // WhatsApp Contact Methods
  getContact(phone: string): Promise<WhatsAppContact | undefined>;
  upsertContact(phone: string, data: Partial<Omit<WhatsAppContact, 'id' | 'phone' | 'createdAt' | 'updatedAt'>>): Promise<WhatsAppContact>;
}

export class DatabaseStorage implements IStorage {
  async getFlows(): Promise<Flow[]> {
    return await db.select().from(flows).orderBy(desc(flows.updatedAt));
  }

  async getFlow(id: string): Promise<Flow | undefined> {
    const [flow] = await db.select().from(flows).where(eq(flows.id, id));
    return flow;
  }

  async createFlow(insertFlow: InsertFlow): Promise<Flow> {
    const [flow] = await db.insert(flows).values(insertFlow).returning();
    return flow;
  }

  async updateFlow(id: string, updates: Partial<InsertFlow>): Promise<Flow> {
    const [flow] = await db
      .update(flows)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(flows.id, id))
      .returning();
    return flow;
  }

  async deleteFlow(id: string): Promise<void> {
    await db.delete(flows).where(eq(flows.id, id));
  }

  async getGoogleAccount(email: string): Promise<GoogleAccount | undefined> {
    const [account] = await db.select().from(googleAccounts).where(eq(googleAccounts.email, email));
    return account;
  }

  async createOrUpdateGoogleAccount(account: InsertGoogleAccount): Promise<GoogleAccount> {
    // Check if exists
    const existing = await this.getGoogleAccount(account.email);
    if (existing) {
      const [updated] = await db
        .update(googleAccounts)
        .set({ ...account, updatedAt: new Date() })
        .where(eq(googleAccounts.email, account.email))
        .returning();
      return updated;
    }

    const [created] = await db.insert(googleAccounts).values(account).returning();
    return created;
  }

  // WhatsApp Flow Methods
  async getWhatsAppFlows(): Promise<WhatsAppFlow[]> {
    return await db.select().from(whatsappFlows).orderBy(desc(whatsappFlows.updatedAt));
  }

  async getWhatsAppFlow(id: string): Promise<WhatsAppFlow | undefined> {
    const [flow] = await db.select().from(whatsappFlows).where(eq(whatsappFlows.id, id));
    return flow;
  }

  async createWhatsAppFlow(insertFlow: InsertWhatsAppFlow): Promise<WhatsAppFlow> {
    const [flow] = await db.insert(whatsappFlows).values(insertFlow).returning();
    return flow;
  }

  async updateWhatsAppFlow(id: string, updates: Partial<InsertWhatsAppFlow>): Promise<WhatsAppFlow> {
    const [flow] = await db
      .update(whatsappFlows)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(whatsappFlows.id, id))
      .returning();

    if (!flow) {
      throw new Error(`WhatsApp Flow with id ${id} not found`);
    }

    return flow;
  }

  async deleteWhatsAppFlow(id: string): Promise<void> {
    await db.delete(whatsappFlows).where(eq(whatsappFlows.id, id));
  }

  // WhatsApp Contact Methods
  async getContact(phone: string): Promise<WhatsAppContact | undefined> {
    const [contact] = await db.select().from(whatsappContacts).where(eq(whatsappContacts.phone, phone));
    return contact;
  }

  async upsertContact(phone: string, data: Partial<Omit<WhatsAppContact, 'id' | 'phone' | 'createdAt' | 'updatedAt'>>): Promise<WhatsAppContact> {
    const existing = await this.getContact(phone);
    if (existing) {
      const [updated] = await db
        .update(whatsappContacts)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(whatsappContacts.phone, phone))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(whatsappContacts)
      .values({ phone, ...data })
      .returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
