import type { Express } from "express";
import { storage } from "./storage";

const BASE_URL = "https://graph.facebook.com/v18.0";

// ─────────────────────────────────────────────────────────────────────────────
// Credential helpers
// ─────────────────────────────────────────────────────────────────────────────
function getCredentials() {
    const phoneId = process.env.WHATSAPP_PHONE_ID || "";
    const token = process.env.WHATSAPP_ACCESS_TOKEN || "";
    const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || "";
    const wabaId = process.env.WHATSAPP_BUSINESS_ID || "";
    return { phoneId, token, verifyToken, wabaId };
}

// ─────────────────────────────────────────────────────────────────────────────
// Message Senders
// ─────────────────────────────────────────────────────────────────────────────
async function sendWhatsAppMessage(to: string, text: string) {
    const { phoneId, token } = getCredentials();
    if (!phoneId || !token) {
        console.warn("[WhatsApp] Missing credentials — skipping send");
        return;
    }
    const res = await fetch(`${BASE_URL}/${phoneId}/messages`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "text",
            text: { body: text },
        }),
    });
    if (!res.ok) {
        const err = await res.text();
        console.error("[WhatsApp] Send text error:", res.status, err);
    }
}

async function sendWhatsAppButtons(
    to: string,
    bodyText: string,
    buttons: Array<{ id: string; label: string }>
) {
    const { phoneId, token } = getCredentials();
    if (!phoneId || !token) return;

    // WhatsApp only allows max 3 buttons at a time
    const waBtns = buttons.slice(0, 3).map((b) => ({
        type: "reply",
        reply: { id: b.id, title: b.label.slice(0, 20) },
    }));

    const res = await fetch(`${BASE_URL}/${phoneId}/messages`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "interactive",
            interactive: {
                type: "button",
                body: { text: bodyText },
                action: { buttons: waBtns },
            },
        }),
    });
    if (!res.ok) {
        console.error("[WhatsApp] Send buttons error:", res.status, await res.text());
    }
}

async function sendWhatsAppList(
    to: string,
    bodyText: string,
    buttonLabel: string,
    items: Array<{ id: string; label: string; description?: string }>
) {
    const { phoneId, token } = getCredentials();
    if (!phoneId || !token) return;

    const res = await fetch(`${BASE_URL}/${phoneId}/messages`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            messaging_product: "whatsapp",
            to,
            type: "interactive",
            interactive: {
                type: "list",
                body: { text: bodyText },
                action: {
                    button: buttonLabel || "Choose",
                    sections: [
                        {
                            title: "Options",
                            rows: items.map((item) => ({
                                id: item.id,
                                title: item.label.slice(0, 24),
                                description: item.description?.slice(0, 72) || "",
                            })),
                        },
                    ],
                },
            },
        }),
    });
    if (!res.ok) {
        console.error("[WhatsApp] Send list error:", res.status, await res.text());
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Variable interpolation helper
// ─────────────────────────────────────────────────────────────────────────────
function interpolate(text: string, variables: Record<string, string>): string {
    return text.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? `{{${key}}}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Flow Execution Engine
// ─────────────────────────────────────────────────────────────────────────────
async function executeFlow(
    phone: string,
    flowId: string,
    nodeId: string | null,
    variables: Record<string, string>,
    incomingMessage: string
) {
    const flow = await storage.getFlow(flowId);
    if (!flow) {
        await sendWhatsAppMessage(phone, "Sorry, the flow could not be found.");
        return;
    }

    const nodes: any[] = flow.nodes || [];
    const edges: any[] = flow.edges || [];

    // Find starting node — if no nodeId use the first node in the array
    let currentNode = nodeId
        ? nodes.find((n: any) => n.id === nodeId)
        : nodes[0];

    if (!currentNode) {
        await sendWhatsAppMessage(phone, "This flow has no steps configured.");
        return;
    }

    // Helper: find next node after current one via edge
    function getNextNode(sourceId: string, handleId?: string): any | null {
        const edge = edges.find(
            (e: any) => e.source === sourceId && (handleId ? e.sourceHandle === handleId : true)
        );
        if (!edge) return null;
        return nodes.find((n: any) => n.id === edge.target) || null;
    }

    const data = currentNode.data || {};

    switch (currentNode.type) {
        case "keywordTrigger": {
            const next = getNextNode(currentNode.id);
            if (next) {
                await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                await executeFlow(phone, flowId, next.id, variables, "");
            } else {
                await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
            }
            break;
        }

        case "sendMessage": {
            const msg = interpolate(data.message || "", variables);
            await sendWhatsAppMessage(phone, msg);
            const next = getNextNode(currentNode.id);
            if (next) {
                // Immediately execute next node
                await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                await executeFlow(phone, flowId, next.id, variables, "");
            } else {
                // End of flow
                await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
            }
            break;
        }

        case "question": {
            // If we just got here for the first time, send the question
            // If there's an incoming message, it's the answer
            if (incomingMessage && nodeId === currentNode.id) {
                // Save the answer, move on
                const varName = data.variableName || "answer";
                variables[varName] = incomingMessage;
                const next = getNextNode(currentNode.id);
                if (next) {
                    await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                    await executeFlow(phone, flowId, next.id, variables, "");
                } else {
                    await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
                }
            } else {
                // Send the question, wait for response
                const question = interpolate(data.question || data.message || "", variables);
                await sendWhatsAppMessage(phone, question);
                await storage.upsertContact(phone, { currentNodeId: currentNode.id, variables });
            }
            break;
        }

        case "buttons": {
            if (incomingMessage && nodeId === currentNode.id) {
                // User replied with a button ID or label — route to matching edge
                const buttons: any[] = data.buttons || [];
                const matched = buttons.find(
                    (b: any) => b.id === incomingMessage || b.label?.toLowerCase() === incomingMessage.toLowerCase()
                );
                const handleId = matched ? matched.id : undefined;
                const next = getNextNode(currentNode.id, handleId) || getNextNode(currentNode.id);
                if (next) {
                    await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                    await executeFlow(phone, flowId, next.id, variables, "");
                } else {
                    await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
                }
            } else {
                const message = interpolate(data.message || "", variables);
                const buttons: any[] = data.buttons || [];
                if (buttons.length <= 3) {
                    await sendWhatsAppButtons(phone, message, buttons);
                } else {
                    // Fall back to list for >3 options
                    await sendWhatsAppList(phone, message, "Choose", buttons);
                }
                await storage.upsertContact(phone, { currentNodeId: currentNode.id, variables });
            }
            break;
        }

        case "list": {
            if (incomingMessage && nodeId === currentNode.id) {
                const items: any[] = data.items || data.options || [];
                const matched = items.find(
                    (i: any) => i.id === incomingMessage || i.label?.toLowerCase() === incomingMessage.toLowerCase()
                );
                const handleId = matched ? matched.id : undefined;
                const next = getNextNode(currentNode.id, handleId) || getNextNode(currentNode.id);
                if (next) {
                    await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                    await executeFlow(phone, flowId, next.id, variables, "");
                } else {
                    await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
                }
            } else {
                const message = interpolate(data.message || "", variables);
                const items: any[] = data.items || data.options || [];
                await sendWhatsAppList(phone, message, data.buttonLabel || "Choose", items);
                await storage.upsertContact(phone, { currentNodeId: currentNode.id, variables });
            }
            break;
        }

        case "condition": {
            const varVal = variables[data.variable] || "";
            let conditionMet = false;
            switch (data.operator) {
                case "equals": conditionMet = varVal === data.value; break;
                case "not_equals": conditionMet = varVal !== data.value; break;
                case "contains": conditionMet = varVal.includes(data.value || ""); break;
                case "starts_with": conditionMet = varVal.startsWith(data.value || ""); break;
                case "greater_than": conditionMet = parseFloat(varVal) > parseFloat(data.value || "0"); break;
                case "less_than": conditionMet = parseFloat(varVal) < parseFloat(data.value || "0"); break;
                default: conditionMet = !!varVal;
            }
            const next = getNextNode(currentNode.id, conditionMet ? "true" : "false") || getNextNode(currentNode.id);
            if (next) {
                await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                await executeFlow(phone, flowId, next.id, variables, "");
            } else {
                await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
            }
            break;
        }

        case "timeDelay": {
            // Cannot actually delay over webhook; just skip and move to next node
            const next = getNextNode(currentNode.id);
            if (next) {
                await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                await executeFlow(phone, flowId, next.id, variables, "");
            } else {
                await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
            }
            break;
        }

        case "aiAssist": {
            // Call Gemini with the configured prompt
            const apiKey = process.env.GEMINI_API_KEY || "";
            if (!apiKey) {
                await sendWhatsAppMessage(phone, "AI is not configured.");
                break;
            }
            const systemPrompt = interpolate(data.prompt || data.systemPrompt || "You are a helpful assistant.", variables);
            try {
                const geminiRes = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            contents: [
                                { role: "user", parts: [{ text: systemPrompt }] },
                                { role: "user", parts: [{ text: incomingMessage }] },
                            ],
                            generationConfig: { temperature: 0.7, maxOutputTokens: 512 },
                        }),
                    }
                );
                const geminiData = await geminiRes.json() as any;
                const reply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || "I'm not sure how to respond.";
                await sendWhatsAppMessage(phone, reply.trim());
            } catch (err) {
                console.error("[WhatsApp] AI Assist error:", err);
                await sendWhatsAppMessage(phone, "Sorry, AI is temporarily unavailable.");
            }
            const next = getNextNode(currentNode.id);
            if (next) {
                await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                await executeFlow(phone, flowId, next.id, variables, "");
            } else {
                await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
            }
            break;
        }

        case "llm": {
            // Full-featured LLM Node: configurable model, prompt, temperature, save-to-variable
            const apiKey = process.env.GEMINI_API_KEY || "";
            if (!apiKey) {
                await sendWhatsAppMessage(phone, "AI is not configured.");
                break;
            }

            let rawModel = (data.model as string) || "gemini-2.5-flash";
            let model = rawModel.trim().toLowerCase();

            // Handle prefix and map legacy IDs
            if (model.startsWith("models/")) model = model.replace("models/", "");
            if (model.includes("1.5-flash")) model = "gemini-2.5-flash";
            if (model.includes("1.5-pro")) model = "gemini-2.5-pro";

            const temperature = typeof data.temperature === "number" ? data.temperature : 0.7;
            const maxTokens = typeof data.maxTokens === "number" ? data.maxTokens : 512;
            const sendReply = data.sendReply !== false;
            const saveToVariable = (data.saveToVariable as string) || "";

            console.log(`[WhatsApp] LLM Node - Raw: "${rawModel}", Mapped: "${model}", sendReply: ${sendReply}`);

            // Interpolate system prompt with current variables
            const systemPrompt = interpolate(
                data.systemPrompt || "You are a helpful assistant.",
                variables
            );

            // Determine what to send as the "user message" to the AI
            let userQuery = incomingMessage || "(no message)";
            if (data.userPrompt) {
                // If userPrompt is provided, it supports {{message}} to refer to the incoming raw text
                let promptWithMsg = (data.userPrompt as string).replace(/\{\{message\}\}/g, incomingMessage || "");
                // Then interpolate with any other flow variables
                userQuery = interpolate(promptWithMsg, variables);
            }

            let aiReply = "";
            try {
                const geminiRes = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            system_instruction: {
                                parts: [{ text: systemPrompt }],
                            },
                            contents: [
                                { role: "user", parts: [{ text: userQuery }] },
                            ],
                            generationConfig: {
                                temperature,
                                maxOutputTokens: maxTokens,
                            },
                        }),
                    }
                );
                const geminiData = await geminiRes.json() as any;
                if (!geminiRes.ok) {
                    console.error("[WhatsApp] Gemini API Error:", geminiData);
                    aiReply = "Sorry, AI is temporarily unavailable.";
                } else {
                    aiReply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
                        || "I'm not sure how to respond.";
                    console.log("[WhatsApp] AI Reply received:", aiReply.slice(0, 50) + "...");
                }
            } catch (err) {
                console.error("[WhatsApp] LLM Node Exception:", err);
                aiReply = "Sorry, AI is temporarily unavailable.";
            }

            // Optionally save AI reply to a variable
            if (saveToVariable) {
                variables[saveToVariable] = aiReply;
            }

            // Optionally send the reply to the user
            if (sendReply) {
                await sendWhatsAppMessage(phone, aiReply);
            }

            const llmNext = getNextNode(currentNode.id);
            if (llmNext) {
                await storage.upsertContact(phone, { currentNodeId: llmNext.id, variables });
                await executeFlow(phone, flowId, llmNext.id, variables, "");
            } else {
                await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
            }
            break;
        }

        default: {
            // Unknown node type — skip ahead
            const next = getNextNode(currentNode.id);
            if (next) {
                await storage.upsertContact(phone, { currentNodeId: next.id, variables });
                await executeFlow(phone, flowId, next.id, variables, "");
            } else {
                await storage.upsertContact(phone, { currentNodeId: null, currentFlowId: null, variables });
            }
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Meta API helper (server-side proxy, keeps credentials secret)
// ─────────────────────────────────────────────────────────────────────────────
async function metaRequest(path: string, method: string, body?: any) {
    const { token } = getCredentials();
    const url = `${BASE_URL}${path}`;
    const opts: RequestInit = {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    const data = await res.json();
    return { status: res.status, data };
}

// ─────────────────────────────────────────────────────────────────────────────
// Route Registration
// ─────────────────────────────────────────────────────────────────────────────
export function registerWhatsAppRoutes(app: Express) {
    // ── Webhook Verification (GET) ─────────────────────────────────────────────
    app.get("/api/whatsapp/webhook", (req, res) => {
        const { verifyToken } = getCredentials();
        const mode = req.query["hub.mode"];
        const token = req.query["hub.verify_token"];
        const challenge = req.query["hub.challenge"];

        if (mode === "subscribe" && token === verifyToken) {
            console.log("[WhatsApp] Webhook verified ✓");
            return res.status(200).send(challenge);
        }
        console.warn("[WhatsApp] Webhook verification failed — check WHATSAPP_VERIFY_TOKEN");
        res.status(403).send("Forbidden");
    });

    // ── Webhook Messages (POST) ────────────────────────────────────────────────
    app.post("/api/whatsapp/webhook", async (req, res) => {
        // Always acknowledge immediately to avoid Meta retries
        res.status(200).send("EVENT_RECEIVED");

        try {
            const body = req.body;
            const entry = body?.entry?.[0];
            const change = entry?.changes?.[0];
            const value = change?.value;

            if (!value?.messages?.length) return; // Not a message event (e.g. status update)

            const msg = value.messages[0];
            const phone = msg.from;
            const contactName = value.contacts?.[0]?.profile?.name || "";

            // Extract message text or interactive reply
            let incomingText = "";
            if (msg.type === "text") {
                incomingText = msg.text?.body || "";
            } else if (msg.type === "interactive") {
                incomingText =
                    msg.interactive?.button_reply?.id ||
                    msg.interactive?.list_reply?.id ||
                    "";
            }

            console.log(`[WhatsApp] Message from ${phone}: "${incomingText}"`);

            // Load or create contact
            let contact = await storage.getContact(phone);
            if (!contact) {
                contact = await storage.upsertContact(phone, { name: contactName });
            }

            // If contact is mid-flow, continue it
            if (contact.currentFlowId && contact.currentNodeId) {
                await executeFlow(
                    phone,
                    contact.currentFlowId,
                    contact.currentNodeId,
                    contact.variables || {},
                    incomingText
                );
                return;
            }

            // --- Keyword Trigger Logic ---
            // Scan all flows for keywordTrigger nodes that match the incoming text
            const flows = await storage.getFlows();
            for (const f of flows) {
                const nodes = f.nodes || [];
                const triggerNode = nodes.find((n: any) =>
                    n.type === 'keywordTrigger' &&
                    Array.isArray(n.data?.keywords) &&
                    n.data.keywords.some((kw: string) =>
                        kw.trim() && incomingText.toLowerCase().includes(kw.trim().toLowerCase())
                    )
                );

                if (triggerNode) {
                    console.log(`[WhatsApp] Keyword trigger matched in flow "${f.name}" (${f.id})`);
                    await storage.upsertContact(phone, {
                        currentFlowId: f.id,
                        currentNodeId: triggerNode.id,
                        variables: {},
                        name: contactName // Ensure name is saved
                    });

                    // Start execution from the trigger node
                    await executeFlow(phone, f.id, triggerNode.id, {}, incomingText);
                    return;
                }
            }

            // Otherwise: start the first published flow
            if (!flows.length) {
                await sendWhatsAppMessage(phone, "No flows are configured yet.");
                return;
            }
            const flow = flows[0]; // Use first flow as default
            await storage.upsertContact(phone, {
                name: contactName,
                currentFlowId: flow.id,
                currentNodeId: null,
                variables: {},
            });
            await executeFlow(phone, flow.id, null, {}, incomingText);

        } catch (err) {
            console.error("[WhatsApp] Webhook processing error:", err);
        }
    });

    // ── WhatsApp Flows API Proxy ───────────────────────────────────────────────
    // All routes proxy to Meta's Graph API, keeping credentials server-side

    function requireToken(res: any) {
        const { token, wabaId } = getCredentials();
        if (!token) {
            res.status(500).json({ message: "WHATSAPP_ACCESS_TOKEN not configured in .env" });
            return null;
        }
        return { token, wabaId };
    }

    // List all Flows from Meta
    app.get("/api/meta/flows", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        if (!creds.wabaId) return res.status(500).json({ message: "WHATSAPP_BUSINESS_ID not configured in .env" });
        const { status, data } = await metaRequest(`/${creds.wabaId}/flows`, "GET");
        res.status(status).json(data);
    });

    // Create a new Flow in Meta
    app.post("/api/meta/flows", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        if (!creds.wabaId) return res.status(500).json({ message: "WHATSAPP_BUSINESS_ID not configured in .env" });
        const { status, data } = await metaRequest(`/${creds.wabaId}/flows`, "POST", req.body);
        res.status(status).json(data);
    });

    // Get single Flow details from Meta
    app.get("/api/meta/flows/:flowId", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        const fields = "id,name,categories,preview,status,validation_errors,json_version,data_api_version,endpoint_uri";
        const { status, data } = await metaRequest(`/${req.params.flowId}?fields=${fields}`, "GET");
        res.status(status).json(data);
    });

    // Get Flow preview URL
    app.get("/api/meta/flows/:flowId/preview", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        const { status, data } = await metaRequest(`/${req.params.flowId}?fields=preview.invalidate(false)`, "GET");
        res.status(status).json(data);
    });

    // Upload / update Flow JSON asset
    app.post("/api/meta/flows/:flowId/assets", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        // flow_json must be sent as JSON-stringified string in the body
        const { flowJson } = req.body;
        if (!flowJson) return res.status(400).json({ message: "flowJson is required" });

        const { token } = getCredentials();
        const form = new FormData();
        const blob = new Blob([flowJson], { type: "application/json" });
        form.append("file", blob, "flow.json");
        form.append("name", "flow.json");
        form.append("asset_type", "FLOW_JSON");

        const uploadRes = await fetch(`${BASE_URL}/${req.params.flowId}/assets`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: form,
        });
        const uploadData = await uploadRes.json();
        res.status(uploadRes.status).json(uploadData);
    });

    // Publish a Flow
    app.post("/api/meta/flows/:flowId/publish", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        const { status, data } = await metaRequest(`/${req.params.flowId}/publish`, "POST");
        res.status(status).json(data);
    });

    // Deprecate a Flow
    app.post("/api/meta/flows/:flowId/deprecate", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        const { status, data } = await metaRequest(`/${req.params.flowId}/deprecate`, "POST");
        res.status(status).json(data);
    });

    // Delete a Flow (only DRAFT status)
    app.delete("/api/meta/flows/:flowId", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        const { status, data } = await metaRequest(`/${req.params.flowId}`, "DELETE");
        res.status(status).json(data);
    });

    // Update Flow metadata (name, categories, endpoint_uri)
    app.patch("/api/meta/flows/:flowId", async (req, res) => {
        const creds = requireToken(res);
        if (!creds) return;
        const { status, data } = await metaRequest(`/${req.params.flowId}`, "POST", req.body);
        res.status(status).json(data);
    });

    console.log("[WhatsApp] Routes registered ✓");
}
