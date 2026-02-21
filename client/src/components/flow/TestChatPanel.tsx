import React, { useState, useEffect, useRef } from 'react';
import { X, Send, RotateCcw, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import useFlowStore from './store';
import { Node, Edge } from 'reactflow';

interface Message {
    id: string;
    text: string;
    sender: 'bot' | 'user';
    timestamp: Date;
    type?: 'text' | 'image' | 'options';
    options?: any[];
}

export function TestChatPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const { nodes, edges } = useFlowStore();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
    const [isWaitingForInput, setIsWaitingForInput] = useState(false);
    const executionContext = useRef<Record<string, any>>({});
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom of chat
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    // Start the flow when panel opens
    useEffect(() => {
        if (isOpen) {
            startFlow();
        }
    }, [isOpen]);

    const startFlow = () => {
        setMessages([]);
        setCurrentNodeId(null);
        setIsWaitingForInput(false);
        executionContext.current = {};

        // Find start node (simplistic: first node or one without targets? usually one without *sources* but here we just pick the first one or a specific start node if we had one)
        // For now, let's look for a node that has no incoming handles occupied, or just the first one user added?
        // Better: Find node with no incoming edges.
        const nodesWithIncomingEdges = new Set(edges.map(e => e.target));
        const startNode = nodes.find(n => !nodesWithIncomingEdges.has(n.id));

        if (startNode) {
            processNode(startNode);
        } else if (nodes.length > 0) {
            // Fallback: just start with first node
            processNode(nodes[0]);
        } else {
            addBotMessage("No nodes found in the flow.");
        }
    };

    const resolveVariables = (text: string) => {
        if (!text) return "";
        return text.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
            const trimmedKey = key.trim();
            // Case-insensitive lookup
            const contextKey = Object.keys(executionContext.current).find(
                k => k.toLowerCase() === trimmedKey.toLowerCase()
            );
            return contextKey ? String(executionContext.current[contextKey]) : match;
        });
    };

    const processNode = (node: Node) => {
        setCurrentNodeId(node.id);

        // 1. Execute Node Logic
        switch (node.type) {
            case 'sendMessage':
                addBotMessage(node.data.text || "...");
                // Move to next node automatically
                setTimeout(() => moveNext(node.id), 1000);
                break;

            case 'question':
                addBotMessage(node.data.question || "...");
                setIsWaitingForInput(true);
                // Wait for user input (handled in handleSend)
                break;

            case 'list':
            case 'buttons':
                addBotMessage(node.data.question || node.data.title || "Choose an option:", 'options', node.data.options || node.data.buttons || []);
                setIsWaitingForInput(true);
                // Wait for option selection
                break;

            case 'googleSpreadsheet':
                addBotMessage("⚡ Running Google Sheets action...");

                console.log("[TestChatPanel] Executing Google Sheets with Context:", JSON.stringify(executionContext.current));
                console.log("[TestChatPanel] Mapping:", JSON.stringify(node.data.mapping));

                // Call the test endpoint which now handles variable resolution
                fetch('/api/google/sheets/test', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: node.data.selectedAccount,
                        spreadsheetId: node.data.sheetId,
                        sheetName: node.data.sheetName,
                        action: node.data.action,
                        mapping: node.data.mapping || {},
                        lookupColumn: node.data.lookupColumn,
                        lookupValue: node.data.lookupValue,
                        preventDuplicates: node.data.preventDuplicates,
                        context: executionContext.current // Pass the current value
                    })
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            const resolvedStr = data.debugInfo ? `\nResolved values: ${JSON.stringify(data.debugInfo.resolvedRow)}` : '';
                            addBotMessage(`✅ ${data.message || 'Action completed successfully'}${resolvedStr}`);
                        } else {
                            addBotMessage(`❌ Google Sheets Error: ${data.message || 'Unknown error'}`);
                        }
                        setTimeout(() => moveNext(node.id), 1000);
                    })
                    .catch(err => {
                        addBotMessage(`❌ Failed to connect to Google Sheets: ${err.message}`);
                        setTimeout(() => moveNext(node.id), 1000);
                    });
                break;

            case 'condition':
                addBotMessage("🧐 Evaluating conditions...");
                const conditions = node.data.conditions || [];
                const matchLogic = node.data.matchLogic || 'AND';

                const results = conditions.map((cond: any) => {
                    const searchKey = (cond.variable || "").trim();
                    const varValue = resolveVariables(`{{${searchKey}}}`);
                    const targetValue = cond.value;

                    switch (cond.operator) {
                        case 'eq': return String(varValue) === String(targetValue);
                        case 'neq': return String(varValue) !== String(targetValue);
                        case 'contains': return String(varValue).includes(String(targetValue));
                        case 'not_contains': return !String(varValue).includes(String(targetValue));
                        case 'starts_with': return String(varValue).startsWith(String(targetValue));
                        case 'gt': return Number(varValue) > Number(targetValue);
                        case 'lt': return Number(varValue) < Number(targetValue);
                        default: return false;
                    }
                });

                let isMatch = false;
                if (matchLogic === 'AND') {
                    isMatch = results.every((r: boolean) => r);
                } else {
                    isMatch = results.some((r: boolean) => r);
                }

                setTimeout(() => {
                    if (isMatch) {
                        addBotMessage("✅ Condition met");
                        moveNext(node.id, 'true');
                    } else {
                        addBotMessage("ℹ️ Condition not met");
                        moveNext(node.id, 'false');
                    }
                }, 800);
                break;

            case 'llm':
                addBotMessage("🧠 Thinking...");

                // Prepare prompts
                const systemPrompt = resolveVariables(node.data.systemPrompt || "");
                let userPrompt = node.data.userPrompt || "{{message}}";

                // Get last user message if available
                const lastUserMsg = messages.filter((m: Message) => m.sender === 'user').pop()?.text || "";

                // Resolve {{message}} and other variables
                const resolvedUserPrompt = resolveVariables(userPrompt.replace(/\{\{message\}\}/g, lastUserMsg));

                fetch('/api/ai/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        systemPrompt,
                        userPrompt: resolvedUserPrompt,
                        model: node.data.model,
                        temperature: node.data.temperature,
                        maxTokens: node.data.maxTokens
                    })
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.reply) {
                            if (node.data.sendReply !== false) {
                                addBotMessage(data.reply);
                            }

                            if (node.data.saveToVariable) {
                                executionContext.current[node.data.saveToVariable] = data.reply;
                            }

                            setTimeout(() => moveNext(node.id), 1000);
                        } else {
                            addBotMessage(`❌ AI Error: ${data.message || 'Unknown error'}`);
                            setTimeout(() => moveNext(node.id), 1000);
                        }
                    })
                    .catch(err => {
                        addBotMessage(`❌ AI Connection Error: ${err.message}`);
                        setTimeout(() => moveNext(node.id), 1000);
                    });
                break;

            default:
                addBotMessage(`[Executed ${node.type}]`);
                setTimeout(() => moveNext(node.id), 500);
                break;
        }
    };

    const moveNext = (currentId: string, sourceHandle?: string) => {
        // Find outgoing edge
        let outgoingEdge: Edge | undefined;

        if (sourceHandle) {
            outgoingEdge = edges.find((e: Edge) => e.source === currentId && e.sourceHandle === sourceHandle);
        } else {
            outgoingEdge = edges.find((e: Edge) => e.source === currentId);
        }

        if (outgoingEdge) {
            const nextNode = nodes.find((n: Node) => n.id === outgoingEdge?.target);
            if (nextNode) {
                processNode(nextNode);
            } else {
                addBotMessage("[End of Flow]");
            }
        } else {
            addBotMessage("[End of Flow]");
        }
    };

    const addBotMessage = (text: string, type: 'text' | 'options' = 'text', options: any[] = []) => {
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            text,
            sender: 'bot',
            timestamp: new Date(),
            type,
            options
        }]);
    };

    const addUserMessage = (text: string) => {
        setMessages(prev => [...prev, {
            id: Date.now().toString(),
            text,
            sender: 'user',
            timestamp: new Date()
        }]);
    };

    const handleSend = () => {
        if (!input.trim()) return;

        addUserMessage(input);
        const userText = input;
        setInput('');
        setIsWaitingForInput(false);

        // Process response
        if (currentNodeId) {
            const currentNode = nodes.find(n => n.id === currentNodeId);
            if (currentNode?.type === 'question' && currentNode.data.variable) {
                const varName = currentNode.data.variable.trim();
                executionContext.current[varName] = userText;
                // console.log(`Saved variable: ${varName} = ${userText}`);
            }
            // If we were at a question node, simple move next
            moveNext(currentNodeId);
        }
    };

    const handleOptionClick = (optionLabel: string, optionIndex: number) => {
        addUserMessage(optionLabel);
        setIsWaitingForInput(false);

        if (currentNodeId) {
            const currentNode = nodes.find(n => n.id === currentNodeId);
            if ((currentNode?.type === 'list' || currentNode?.type === 'buttons') && currentNode.data.variable) {
                const varName = currentNode.data.variable.trim();
                executionContext.current[varName] = optionLabel;
            }
            // Match the specific handle (works for both btn-X and option-X)
            const handleId = currentNode?.type === 'buttons' ? `btn-${optionIndex}` : `option-${optionIndex}`;
            moveNext(currentNodeId, handleId);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="absolute right-0 top-0 bottom-0 w-[400px] bg-white border-l border-border shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="h-16 border-b border-border flex items-center justify-between px-6 bg-slate-50">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Play className="w-4 h-4 text-green-600" />
                    Test Bot
                </h2>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={startFlow} title="Restart Flow">
                        <RotateCcw className="w-4 h-4 text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={onClose}>
                        <X className="w-5 h-5 text-slate-500" />
                    </Button>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#e5ddd5]" ref={scrollRef}>
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-lg px-4 py-2 shadow-sm text-sm ${msg.sender === 'user'
                                ? 'bg-[#dcf8c6] text-slate-800 rounded-tr-none'
                                : 'bg-white text-slate-800 rounded-tl-none'
                                }`}
                        >
                            {msg.text}
                            {msg.type === 'options' && msg.options && (
                                <div className="mt-2 flex flex-col gap-2">
                                    {msg.options.map((opt, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleOptionClick(opt.label, idx)}
                                            disabled={!isWaitingForInput}
                                            className="w-full text-center py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-blue-600 border border-slate-200 rounded text-xs transition-colors"
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div className="text-[10px] text-slate-400 text-right mt-1 opacity-70">
                                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    </div>
                ))}
                {isWaitingForInput && messages[messages.length - 1]?.sender === 'bot' && messages[messages.length - 1]?.type !== 'options' && (
                    <div className="text-xs text-slate-500 text-center italic">Bot is waiting for reply...</div>
                )}
            </div>

            {/* Debug Variables Section */}
            {Object.keys(executionContext.current).length > 0 && (
                <div className="px-4 py-2 border-t border-slate-200 bg-slate-50">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex justify-between items-center">
                        <span>Variables Captured</span>
                        <span className="bg-slate-200 text-slate-500 px-1 rounded">{Object.keys(executionContext.current).length}</span>
                    </div>
                    <div className="flex flex-wrap gap-1 max-h-[60px] overflow-y-auto">
                        {Object.entries(executionContext.current).map(([key, value]) => (
                            <div key={key} className="text-[10px] bg-white border border-slate-200 rounded-md px-1.5 py-0.5 flex items-center gap-1 shadow-sm">
                                <span className="font-mono text-orange-600 font-bold">{key}:</span>
                                <span className="text-slate-600 truncate max-w-[80px]">{String(value)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-border">
                <div className="flex gap-2">
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Type a message..."
                        disabled={!isWaitingForInput}
                        className="flex-1"
                    />
                    <Button onClick={handleSend} disabled={!isWaitingForInput || !input.trim()}>
                        <Send className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
