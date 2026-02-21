import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";


import { seedDatabase } from "./seed";
import { registerGoogleRoutes } from "./google_auth";
import { registerWhatsAppFlowRoutes } from "./whatsapp_flows";
import { registerWhatsAppRoutes } from "./whatsapp";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Register Google Auth Routes
  registerGoogleRoutes(app);

  // Register WhatsApp Flow Routes (local CRUD)
  registerWhatsAppFlowRoutes(app);

  // Register WhatsApp Cloud API + Flows API proxy routes
  registerWhatsAppRoutes(app);

  // Seed default data
  await seedDatabase();

  app.get(api.flows.list.path, async (req, res) => {
    const flows = await storage.getFlows();
    res.json(flows);
  });

  app.get(api.flows.get.path, async (req, res) => {
    const flow = await storage.getFlow(req.params.id);
    if (!flow) {
      return res.status(404).json({ message: 'Flow not found' });
    }
    res.json(flow);
  });

  app.post(api.flows.create.path, async (req, res) => {
    try {
      const input = api.flows.create.input.parse(req.body);
      const flow = await storage.createFlow(input);
      res.status(201).json(flow);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.flows.update.path, async (req, res) => {
    try {
      const input = api.flows.update.input.parse(req.body);
      const flow = await storage.updateFlow(req.params.id, input);
      if (!flow) {
        return res.status(404).json({ message: 'Flow not found' });
      }
      res.json(flow);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.flows.delete.path, async (req, res) => {
    await storage.deleteFlow(req.params.id);
    res.status(204).send();
  });

  // AI Assist route (Gemini) - generates actual React Flow nodes and edges
  app.post(api.ai.generate.path, async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ message: "Prompt is required" });
      }

      const apiKey = process.env.GEMINI_API_KEY || "";
      console.log("[AI] GEMINI_API_KEY present:", !!apiKey, apiKey ? `(length: ${apiKey.length})` : "(MISSING!)");
      if (!apiKey) {
        return res.status(500).json({ message: "GEMINI_API_KEY is not configured. Please add it to your .env file." });
      }

      const systemPrompt = `You are an expert chatbot flow designer. Generate a chatbot flow as valid JSON for a React Flow diagram.

Available node types and their data structure:
- "sendMessage": { label: string, message: string }
- "question": { label: string, question: string, variableName: string }
- "buttons": { label: string, message: string, buttons: [{id: string, label: string}] }
- "condition": { label: string, variable: string, operator: string, value: string }
- "timeDelay": { label: string, delay: number, unit: "seconds"|"minutes"|"hours" }

Rules:
1. Create 3-8 nodes that form a logical conversation flow.
2. Arrange nodes vertically: each node 180px below the previous (y = index * 180).
3. All x positions should be 300.
4. Connect nodes with edges from top to bottom using their IDs.
5. Node IDs should be "node_1", "node_2", etc.
6. Edge IDs should be "edge_1", "edge_2", etc. with source and target matching node IDs.
7. Return ONLY a raw JSON object with "nodes" and "edges" arrays. No markdown, no explanation.

Example format:
{"nodes":[{"id":"node_1","type":"sendMessage","position":{"x":300,"y":0},"data":{"label":"Welcome","message":"Hello! How can I help?"}}],"edges":[{"id":"edge_1","source":"node_1","target":"node_2","type":"custom"}]}

User's flow request: ${prompt}`;

      // Call Gemini v1beta REST API — gemini-2.5-flash confirmed working with this key
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
          }),
        }
      );

      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        console.error("Gemini API error:", geminiRes.status, errText);
        let errJson: any = {};
        try { errJson = JSON.parse(errText); } catch { }
        const errMessage = errJson?.error?.message || errText || `HTTP ${geminiRes.status}`;
        if (geminiRes.status === 429) {
          return res.status(429).json({ message: `Rate limit: ${errMessage}` });
        }
        if (geminiRes.status === 400) {
          return res.status(400).json({ message: `Bad request to Gemini: ${errMessage}` });
        }
        if (geminiRes.status === 403 || geminiRes.status === 401) {
          return res.status(500).json({ message: `Gemini API key error: ${errMessage}` });
        }
        return res.status(500).json({ message: `Gemini API error (${geminiRes.status}): ${errMessage}` });
      }

      const geminiData = await geminiRes.json() as any;
      let text: string = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      text = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();

      let parsed: { nodes: any[]; edges: any[] };
      try {
        parsed = JSON.parse(text);
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          throw new Error("Invalid structure");
        }
      } catch (parseErr) {
        console.error("Failed to parse AI JSON:", text);
        return res.status(500).json({ message: "AI returned invalid flow data. Please try a different prompt." });
      }

      res.json({ nodes: parsed.nodes, edges: parsed.edges });

    } catch (error) {
      console.error("AI Generation error:", error);
      res.status(500).json({ message: "Failed to generate AI flow" });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    try {
      let { systemPrompt, userPrompt, model, temperature, maxTokens } = req.body;
      const apiKey = process.env.GEMINI_API_KEY || "";

      const { log } = await import("./index");
      log(`[Test AI] Request model: "${model}"`);

      // Robust mapping for experimental environments
      let targetModel = String(model || "gemini-2.5-flash").trim().toLowerCase();

      // Remove models/ prefix if present for uniform check
      if (targetModel.startsWith("models/")) {
        targetModel = targetModel.replace("models/", "");
      }

      if (targetModel.includes("1.5-flash")) targetModel = "gemini-2.5-flash";
      if (targetModel.includes("1.5-pro")) targetModel = "gemini-2.5-pro";

      log(`[Test AI] Mapped model to: "${targetModel}"`);

      if (!apiKey) {
        return res.status(500).json({ message: "Gemini API key not configured" });
      }

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemPrompt || "You are a helpful assistant." }],
            },
            contents: [
              { role: "user", parts: [{ text: userPrompt || "Hello" }] },
            ],
            generationConfig: {
              temperature: temperature ?? 0.7,
              maxOutputTokens: maxTokens ?? 512,
            },
          }),
        }
      );

      const data = await geminiRes.json() as any;
      if (!geminiRes.ok) {
        console.error("[Test AI] Gemini Error:", data);
        res.setHeader('X-Debug-Model', targetModel);
        return res.status(geminiRes.status).json({ message: data.error?.message || "AI Error" });
      }

      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response from AI";
      res.setHeader('X-Debug-Model', targetModel);
      res.json({ reply });
    } catch (err: any) {
      console.error("[Test AI] Chat error:", err);
      res.status(500).json({ message: err.message || "Internal server error" });
    }
  });

  // Webhook Test Route
  app.post('/api/webhook/test', async (req, res) => {
    try {
      const { url, method, headers, body } = req.body;

      if (!url) {
        return res.status(400).json({ message: "URL is required" });
      }

      const options: any = {
        method: method || 'GET',
        headers: headers ? JSON.parse(headers) : {},
      };

      if (['POST', 'PUT', 'PATCH'].includes(options.method) && body) {
        options.body = body;
        // Ensure Content-Type is set if body is present
        if (!options.headers['Content-Type'] && !options.headers['content-type']) {
          options.headers['Content-Type'] = 'application/json';
        }
      }

      const response = await fetch(url, options);
      const responseText = await response.text();

      let responseBody;
      try {
        responseBody = JSON.parse(responseText);
      } catch (e) {
        responseBody = responseText;
      }

      res.json({
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        body: responseBody,
      });

    } catch (error: any) {
      console.error("Webhook Test Error:", error);
      res.status(500).json({ message: error.message || "Failed to test webhook" });
    }
  });

  return httpServer;
}
