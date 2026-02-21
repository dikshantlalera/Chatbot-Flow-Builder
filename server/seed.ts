import { storage } from "./storage";
import { type InsertFlow } from "@shared/schema";

export async function seedDatabase() {
  const flows = await storage.getFlows();
  if (flows.length === 0) {
    const defaultFlow: InsertFlow = {
      name: "Welcome Flow",
      nodes: [
        {
          id: "1",
          type: "sendMessage",
          position: { x: 100, y: 100 },
          data: { label: "Welcome Message", message: "Hello! Welcome to our service." },
        },
        {
          id: "2",
          type: "question",
          position: { x: 400, y: 100 },
          data: { label: "Name Question", question: "What is your name?" },
        },
      ],
      edges: [
        { id: "e1-2", source: "1", target: "2", type: "smoothstep" },
      ],
    };
    await storage.createFlow(defaultFlow);
    console.log("Seeded default flow");
  }
}
