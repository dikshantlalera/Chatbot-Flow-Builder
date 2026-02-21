import { Router } from "express";
import { storage } from "./storage";
import { insertWhatsAppFlowSchema } from "@shared/schema";
import { z } from "zod";

export function registerWhatsAppFlowRoutes(app: Router) {
    // Get all WhatsApp Flows
    app.get("/api/whatsapp-flows", async (req, res) => {
        try {
            const flows = await storage.getWhatsAppFlows();
            res.json(flows);
        } catch (error: any) {
            console.error("Error fetching WhatsApp flows:", error);
            res.status(500).json({ message: error.message });
        }
    });

    // Get single WhatsApp Flow
    app.get("/api/whatsapp-flows/:id", async (req, res) => {
        try {
            const flow = await storage.getWhatsAppFlow(req.params.id);
            if (!flow) {
                return res.status(404).json({ message: "Flow not found" });
            }
            res.json(flow);
        } catch (error: any) {
            console.error("Error fetching WhatsApp flow:", error);
            res.status(500).json({ message: error.message });
        }
    });

    // Create WhatsApp Flow
    app.post("/api/whatsapp-flows", async (req, res) => {
        try {
            const validated = insertWhatsAppFlowSchema.parse(req.body);
            const flow = await storage.createWhatsAppFlow(validated);
            res.json(flow);
        } catch (error: any) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({ message: "Invalid data", errors: error.errors });
            }
            console.error("Error creating WhatsApp flow:", error);
            res.status(500).json({ message: error.message });
        }
    });

    // Update WhatsApp Flow
    app.put("/api/whatsapp-flows/:id", async (req, res) => {
        try {
            const validated = insertWhatsAppFlowSchema.partial().parse(req.body);
            const flow = await storage.updateWhatsAppFlow(req.params.id, validated);
            res.json(flow);
        } catch (error: any) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({ message: "Invalid data", errors: error.errors });
            }
            console.error("Error updating WhatsApp flow:", error);
            res.status(500).json({ message: error.message });
        }
    });

    // Delete WhatsApp Flow
    app.delete("/api/whatsapp-flows/:id", async (req, res) => {
        try {
            await storage.deleteWhatsAppFlow(req.params.id);
            res.json({ success: true });
        } catch (error: any) {
            console.error("Error deleting WhatsApp flow:", error);
            res.status(500).json({ message: error.message });
        }
    });
}
