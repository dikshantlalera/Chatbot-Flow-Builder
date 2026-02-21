import { pgTable, text, serial, integer, boolean, timestamp, jsonb, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const flows = pgTable("flows", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().default("Untitled Flow"),
  nodes: jsonb("nodes").$type<any[]>().notNull().default([]),
  edges: jsonb("edges").$type<any[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertFlowSchema = createInsertSchema(flows).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Flow = typeof flows.$inferSelect;
export type InsertFlow = z.infer<typeof insertFlowSchema>;


export const googleAccounts = pgTable("google_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  scope: text("scope"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertGoogleAccountSchema = createInsertSchema(googleAccounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type GoogleAccount = typeof googleAccounts.$inferSelect;
export type InsertGoogleAccount = z.infer<typeof insertGoogleAccountSchema>;

// WhatsApp Flows table
export const whatsappFlows = pgTable("whatsapp_flows", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  screens: jsonb("screens").$type<any[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWhatsAppFlowSchema = createInsertSchema(whatsappFlows).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type WhatsAppFlow = typeof whatsappFlows.$inferSelect;
export type InsertWhatsAppFlow = z.infer<typeof insertWhatsAppFlowSchema>;

// WhatsApp Contacts table — tracks user state in a flow
export const whatsappContacts = pgTable("whatsapp_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: text("phone").notNull().unique(),
  name: text("name"),
  currentFlowId: uuid("current_flow_id"),
  currentNodeId: text("current_node_id"),
  variables: jsonb("variables").$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWhatsAppContactSchema = createInsertSchema(whatsappContacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type WhatsAppContact = typeof whatsappContacts.$inferSelect;
export type InsertWhatsAppContact = z.infer<typeof insertWhatsAppContactSchema>;

// Re-export chat models for AI integration
export * from "./models/chat";
