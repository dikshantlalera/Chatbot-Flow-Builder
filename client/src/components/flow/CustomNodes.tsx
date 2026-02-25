import React, { memo } from 'react';
import { Handle, Position, NodeProps, NodeToolbar } from 'reactflow';
import {
  MessageSquare, HelpCircle, List, Image, Mic, Video, FileText,
  Settings, Bell, BellOff, Tag, Lightbulb, Users, UserPlus, Bot,
  MessageCircle, LayoutGrid, Clock, ArrowRightLeft, Webhook,
  FileSpreadsheet, Grid3X3, ShoppingCart, Pencil, Trash2, Scissors, Brain, Zap
} from 'lucide-react';
import useFlowStore from './store';
import { WhatsAppMessagePreview } from '../whatsapp-flows/WhatsAppMessagePreview';
import { FormattedText } from '../ui/FormattedText';

const NodeWrapper = ({ children, color, icon: Icon, title, selected, id }: any) => {
  const { deleteNode, disconnectNode, setSelectedNode, nodes } = useFlowStore();

  return (
    <div className={`w-[280px] shadow-sm rounded-lg bg-white border transition-all duration-200 ${selected ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}>
      <NodeToolbar isVisible={selected} position={Position.Top} className="flex gap-1 bg-white p-1 rounded-full shadow-lg border border-slate-200 animate-in fade-in zoom-in duration-200">
        <button
          className="p-1.5 hover:bg-slate-100 rounded-full text-slate-600 transition-colors"
          title="Edit Node"
          onClick={() => {
            const node = nodes.find((n) => n.id === id);
            if (node) setSelectedNode(node);
          }}
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          className="p-1.5 hover:bg-red-50 rounded-full text-red-500 transition-colors"
          title="Delete Node"
          onClick={() => deleteNode(id)}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <button
          className="p-1.5 hover:bg-orange-50 rounded-full text-orange-500 transition-colors"
          title="Disconnect All"
          onClick={() => disconnectNode(id)}
        >
          <Scissors className="w-3.5 h-3.5" />
        </button>
      </NodeToolbar>

      <div className={`text-white px-4 py-2 rounded-t-lg flex items-center gap-2 ${color}`}>
        <Icon className="w-4 h-4" />
        <span className="font-semibold text-sm">{title}</span>
      </div>
      {children}
      <Handle type="target" position={Position.Left} className="w-3 h-3 border-2 border-white bg-slate-400" />
      <Handle type="source" position={Position.Right} className="w-3 h-3 border-2 border-white bg-primary" />
    </div>
  );
};

// --- Send Message Node ---
export const SendMessageNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-red-500" icon={MessageSquare} title="Send Message">
    <div className="p-4 space-y-3">
      {data.mediaType && (
        <div className="bg-slate-100 rounded p-2 flex items-center justify-center text-slate-400 min-h-[60px] relative overflow-hidden group">
          {data.media ? (
            data.mediaType === 'image' ? (
              <img src={data.media} alt="Media" className="w-full h-auto rounded object-cover max-h-[150px]" />
            ) : data.mediaType === 'video' ? (
              <video src={data.media} controls className="w-full h-auto rounded max-h-[150px]" />
            ) : (
              <div className="flex items-center gap-3 bg-white p-3 rounded border border-slate-200 shadow-sm w-full">
                <div className="bg-red-100 p-2 rounded text-red-500">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-700 truncate">{data.mediaName || "Document"}</div>
                  <div className="text-xs text-slate-400 truncate opacity-70">
                    {data.media.startsWith('blob:') ? 'Local File' : 'External URL'}
                  </div>
                </div>
              </div>
            )
          ) : (
            <>
              {data.mediaType === 'image' && <Image className="w-6 h-6" />}
              {data.mediaType === 'audio' && <Mic className="w-6 h-6" />}
              {data.mediaType === 'video' && <Video className="w-6 h-6" />}
              {data.mediaType === 'document' && <FileText className="w-6 h-6" />}
            </>
          )}
        </div>
      )}
      <div className="bg-slate-50 p-3 rounded text-sm text-slate-700 min-h-[40px]">
        <FormattedText text={data.text || "Type your message..."} />
      </div>
    </div>
  </NodeWrapper>
));

// --- Question Node ---
export const QuestionNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-orange-500" icon={HelpCircle} title="Question">
    <div className="p-4 space-y-3">
      <div>
        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Bot Asks:</div>
        <div className="bg-orange-50 p-2 rounded text-sm text-slate-700 border border-orange-100 min-h-[40px]">
          <FormattedText text={data.question || "What is your name?"} />
        </div>
      </div>

      <div>
        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Expected Reply:</div>
        <div className="text-xs bg-white border border-slate-200 px-2 py-1.5 rounded inline-flex items-center gap-1 text-slate-600 w-full">
          <span className="font-semibold text-orange-600">{data.expectedReply || "text_response"}</span>
        </div>
      </div>

      <div>
        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Save Response:</div>
        <div className="text-xs bg-slate-100 px-2 py-1.5 rounded text-slate-500 font-mono">
          {data.variable || "{{variable}}"}
        </div>
      </div>
    </div>
  </NodeWrapper>
));

// --- Buttons Node ---
export const ButtonsNode = memo(({ data, selected, id }: NodeProps) => {
  const { deleteNode, disconnectNode, setSelectedNode, nodes } = useFlowStore();

  return (
    <div className={`w-[280px] shadow-sm rounded-lg bg-white border transition-all duration-200 ${selected ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}>
      <NodeToolbar isVisible={selected} position={Position.Top} className="flex gap-1 bg-white p-1 rounded-full shadow-lg border border-slate-200 animate-in fade-in zoom-in duration-200">
        <button className="p-1.5 hover:bg-slate-100 rounded-full text-slate-600 transition-colors" onClick={() => { const node = nodes.find(n => n.id === id); if (node) setSelectedNode(node); }}><Pencil className="w-3.5 h-3.5" /></button>
        <button className="p-1.5 hover:bg-red-50 rounded-full text-red-500 transition-colors" onClick={() => deleteNode(id)}><Trash2 className="w-3.5 h-3.5" /></button>
        <button className="p-1.5 hover:bg-orange-50 rounded-full text-orange-500 transition-colors" onClick={() => disconnectNode(id)}><Scissors className="w-3.5 h-3.5" /></button>
      </NodeToolbar>

      <div className="bg-orange-500 text-white px-4 py-2 rounded-t-lg flex items-center gap-2">
        <div className="w-4 h-4 rounded-full border-2 border-white flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
        </div>
        <span className="font-semibold text-sm">Buttons</span>
      </div>

      <div className="p-4 space-y-4">
        <div className="mb-3">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Bot Asks:</div>
          <div className="bg-orange-50 p-2 rounded text-sm text-slate-700 border border-orange-100 min-h-[40px]">
            <FormattedText text={data.question || "Choose an option?"} />
          </div>
        </div>

        {data.variable && (
          <div className="mb-3">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Save Response:</div>
            <div className="text-xs bg-slate-100 px-2 py-1.5 rounded text-slate-500 font-mono">
              {data.variable}
            </div>
          </div>
        )}

        <div className="space-y-2">
          {data.buttons && data.buttons.length > 0 ? (
            data.buttons.map((btn: any, index: number) => (
              <div key={index} className="relative flex items-center justify-between bg-white border border-slate-200 rounded px-3 py-2 text-sm text-slate-700 shadow-sm hover:border-orange-300 transition-colors">
                <span className="font-medium">{btn.label}</span>
                <Handle
                  type="source"
                  position={Position.Right}
                  id={`btn-${index}`}
                  className="w-2 h-2 border-2 border-white bg-orange-500 !right-[-6px]"
                />
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-400 italic text-center">No buttons added</div>
          )}

          <div className="relative flex items-center justify-between bg-slate-50 border border-slate-200 border-dashed rounded px-3 py-2 text-sm text-slate-400">
            <span>Default (Fallback)</span>
            <Handle
              type="source"
              position={Position.Right}
              id="default"
              className="w-2 h-2 border-2 border-white bg-slate-400 !right-[-6px]"
            />
          </div>
        </div>
      </div>
      <Handle type="target" position={Position.Left} className="w-3 h-3 border-2 border-white bg-slate-400" />
    </div>
  );
});

// --- List/Condition Node ---
export const ListNode = memo(({ data, selected, id }: NodeProps) => {
  const { deleteNode, disconnectNode, setSelectedNode, nodes } = useFlowStore();
  return (
    <div className={`w-[280px] shadow-sm rounded-lg bg-white border transition-all duration-200 ${selected ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}>
      <NodeToolbar isVisible={selected} position={Position.Top} className="flex gap-1 bg-white p-1 rounded-full shadow-lg border border-slate-200 animate-in fade-in zoom-in duration-200">
        <button className="p-1.5 hover:bg-slate-100 rounded-full text-slate-600 transition-colors" onClick={() => { const node = nodes.find(n => n.id === id); if (node) setSelectedNode(node); }}><Pencil className="w-3.5 h-3.5" /></button>
        <button className="p-1.5 hover:bg-red-50 rounded-full text-red-500 transition-colors" onClick={() => deleteNode(id)}><Trash2 className="w-3.5 h-3.5" /></button>
        <button className="p-1.5 hover:bg-orange-50 rounded-full text-orange-500 transition-colors" onClick={() => disconnectNode(id)}><Scissors className="w-3.5 h-3.5" /></button>
      </NodeToolbar>

      <div className="bg-orange-500 text-white px-4 py-2 rounded-t-lg flex items-center gap-2">
        <List className="w-4 h-4" />
        <span className="font-semibold text-sm">List Message</span>
      </div>

      <div className="p-4 space-y-3">
        {/* Action Button Label */}
        <div className="bg-slate-100 text-slate-600 px-3 py-2 rounded text-sm font-medium border border-slate-200 flex justify-between items-center">
          <span>{data.actionButton || "Select an option"}</span>
          <span className="text-[10px] text-slate-400">▼</span>
        </div>

        <div className="space-y-2">
          {data.options && data.options.length > 0 ? (
            data.options.map((option: any, index: number) => (
              <div key={index} className="relative flex items-center justify-between bg-white border border-slate-200 rounded px-3 py-2 text-sm text-slate-700 shadow-sm hover:border-orange-300">
                <div className="flex flex-col overflow-hidden">
                  <span className="font-medium truncate">{option.label}</span>
                  {option.description && <span className="text-[10px] text-slate-400 truncate">{option.description}</span>}
                </div>
                <Handle
                  type="source"
                  position={Position.Right}
                  id={`option-${index}`}
                  className="w-2 h-2 border-2 border-white bg-orange-500 !right-[-6px]"
                />
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-400 italic text-center">No items added</div>
          )}

          <div className="relative flex items-center justify-between bg-slate-50 border border-slate-200 border-dashed rounded px-3 py-2 text-sm text-slate-400">
            <span>Default (Fallback)</span>
            <Handle
              type="source"
              position={Position.Right}
              id="default"
              className="w-2 h-2 border-2 border-white bg-slate-400 !right-[-6px]"
            />
          </div>
        </div>
      </div>
      <Handle type="target" position={Position.Left} className="w-3 h-3 border-2 border-white bg-slate-400" />
    </div>
  );
});

// --- Condition Node ---
export const ConditionNode = memo(({ data, selected, id }: NodeProps) => {
  const { deleteNode, disconnectNode, setSelectedNode, nodes } = useFlowStore();
  return (
    <div className={`w-[280px] shadow-sm rounded-lg bg-white border transition-all duration-200 ${selected ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}>
      <NodeToolbar isVisible={selected} position={Position.Top} className="flex gap-1 bg-white p-1 rounded-full shadow-lg border border-slate-200 animate-in fade-in zoom-in duration-200">
        <button className="p-1.5 hover:bg-slate-100 rounded-full text-slate-600 transition-colors" onClick={() => { const node = nodes.find(n => n.id === id); if (node) setSelectedNode(node); }}><Pencil className="w-3.5 h-3.5" /></button>
        <button className="p-1.5 hover:bg-red-50 rounded-full text-red-500 transition-colors" onClick={() => deleteNode(id)}><Trash2 className="w-3.5 h-3.5" /></button>
        <button className="p-1.5 hover:bg-orange-50 rounded-full text-orange-500 transition-colors" onClick={() => disconnectNode(id)}><Scissors className="w-3.5 h-3.5" /></button>
      </NodeToolbar>

      <div className="bg-blue-600 text-white px-4 py-2 rounded-t-lg flex items-center gap-2">
        <ArrowRightLeft className="w-4 h-4" />
        <span className="font-semibold text-sm">Condition</span>
      </div>

      <div className="p-4 space-y-4">
        {/* Condition Summary */}
        <div className="bg-slate-50 p-3 rounded border border-slate-200 text-sm space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs bg-white border px-1 rounded text-slate-600">
              {data.conditions?.[0]?.variable || "Var"}
            </span>
            <span className="text-xs text-slate-400 font-bold">
              {data.conditions?.[0]?.operator === 'eq' ? '==' :
                data.conditions?.[0]?.operator === 'neq' ? '!=' :
                  data.conditions?.[0]?.operator || '=='}
            </span>
            <span className="font-mono text-xs bg-white border px-1 rounded text-slate-600">
              {data.conditions?.[0]?.value || "Value"}
            </span>
          </div>
          {data.conditions?.length > 1 && (
            <div className="text-[10px] text-slate-400 text-center uppercase font-bold tracking-wider">
              + {data.conditions.length - 1} more
            </div>
          )}
        </div>

        {/* Outputs */}
        <div className="space-y-3">
          <div className="relative flex items-center justify-between bg-green-50 border border-green-200 rounded px-3 py-2 text-sm text-green-700">
            <span className="font-medium">True</span>
            <Handle type="source" position={Position.Right} id="true" className="w-2 h-2 border-2 border-white bg-green-500 !right-[-6px]" />
          </div>
          <div className="relative flex items-center justify-between bg-red-50 border border-red-200 rounded px-3 py-2 text-sm text-red-700">
            <span className="font-medium">False</span>
            <Handle type="source" position={Position.Right} id="false" className="w-2 h-2 border-2 border-white bg-red-500 !right-[-6px]" />
          </div>
        </div>
      </div>
      <Handle type="target" position={Position.Left} className="w-3 h-3 border-2 border-white bg-slate-400" />
    </div>
  );
});

// --- Text Node Helper ---
const TextContent = ({ label, value }: { label: string, value?: string }) => (
  <div className="p-4 space-y-1">
    <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</div>
    <div className="text-sm text-slate-700 bg-slate-50 p-2 rounded border border-slate-100">
      {value || "Not configured"}
    </div>
  </div>
);

// --- Operations ---

export const AIAssistNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-gray-600" icon={Settings} title="AI Assist">
    <TextContent label="Prompt" value={data.prompt} />
  </NodeWrapper>
));

export const SubscribeNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-yellow-500" icon={Bell} title="Subscribe">
    <div className="p-4 text-sm text-slate-600">Add user to broadcast list</div>
  </NodeWrapper>
));

export const UnsubscribeNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-orange-600" icon={BellOff} title="Unsubscribe">
    <div className="p-4 text-sm text-slate-600">Remove user from list</div>
  </NodeWrapper>
));

export const UpdateAttributeNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-orange-500" icon={Tag} title="Update Attributes">
    <div className="p-4 space-y-1">
      <div className="flex justify-between text-xs font-medium text-slate-500 uppercase">
        <span>Key</span>
        <span>Value</span>
      </div>
      {data.attributes && data.attributes.length > 0 ? (
        <div className="space-y-1">
          {data.attributes.map((attr: any, i: number) => (
            <div key={i} className="flex justify-between text-sm bg-slate-50 p-1.5 rounded">
              <span className="font-semibold">{attr.key}</span>
              <span>{attr.value}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-sm text-slate-400 italic">No attributes set</div>
      )}
    </div>
  </NodeWrapper>
));

export const SetTagsNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-yellow-500" icon={Lightbulb} title="Set Tags">
    <div className="p-4 space-y-1">
      <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tags</div>
      <div className="flex flex-wrap gap-1">
        {data.tags && data.tags.length > 0 ? (
          data.tags.map((tag: string, i: number) => (
            <span key={i} className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
              {tag}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-400 italic">No tags selected</span>
        )}
      </div>
    </div>
  </NodeWrapper>
));

export const AssignTeamNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-blue-600" icon={Users} title="Assign Team">
    <TextContent label="Team" value={data.team} />
  </NodeWrapper>
));

export const AssignUserNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-green-600" icon={UserPlus} title="Assign User">
    <TextContent label="Agent" value={data.user} />
  </NodeWrapper>
));

export const TriggerChatbotNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-purple-600" icon={Bot} title="Trigger Chatbot">
    <TextContent label="Flow ID" value={data.flowId} />
  </NodeWrapper>
));

export const UpdateChatStatusNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-red-600" icon={MessageCircle} title="Update Chat Status">
    <div className="p-4">
      <div className={`text-sm font-semibold px-2 py-1 rounded inline-block
        ${data.status === 'open' ? 'bg-green-100 text-green-700' :
          data.status === 'resolved' ? 'bg-slate-100 text-slate-700' :
            data.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-50'}`}>
        {data.status ? data.status.toUpperCase() : "NO STATUS"}
      </div>
    </div>
  </NodeWrapper>
));

export const TemplateNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-purple-600" icon={LayoutGrid} title="Template">
    <TextContent label="Template Name" value={data.templateName} />
  </NodeWrapper>
));

export const TimeDelayNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-slate-500" icon={Clock} title="Time Delay">
    <div className="p-4 text-center">
      <span className="text-xl font-bold text-slate-700">{data.delayAmount || 0}</span>
      <span className="text-sm text-slate-500 ml-1">{data.delayUnit || 'Minutes'}</span>
    </div>
  </NodeWrapper>
));

// --- WhatsApp Flow ---

export const WhatsAppFlowsNode = memo(({ data, selected, id }: NodeProps) => {
  const hasFlow = data.flowId && data.flowName;

  return (
    <NodeWrapper selected={selected} id={id} color="bg-green-600" icon={ArrowRightLeft} title="WhatsApp Flow">
      <div className="p-4 space-y-3">
        {/* Flow Selection Status */}
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Selected Flow</div>
          {hasFlow ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-2">
              <div className="text-sm font-semibold text-green-900 truncate">{data.flowName}</div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-green-600 font-medium">
                  {data.flowScreenCount || 0} screen{(data.flowScreenCount || 0) !== 1 ? 's' : ''}
                </span>
                {data.fallbackEnabled && (
                  <span className="text-xs bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-medium">
                    Fallback ON
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 border-dashed rounded-lg p-2 text-center">
              <div className="text-xs text-slate-400 italic">No flow selected</div>
            </div>
          )}
        </div>

        {/* Message Preview */}
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Message</div>
          <WhatsAppMessagePreview
            bodyText={data.bodyText || ''}
            buttonLabel={data.buttonLabel || 'Open Form'}
            compact={true}
          />
        </div>
      </div>
    </NodeWrapper>
  );
});

// --- Integrations ---

export const WebhookNode = memo(({ data, selected, id }: NodeProps) => {
  const { deleteNode, disconnectNode, setSelectedNode, nodes } = useFlowStore();
  return (
    <div className={`w-[280px] shadow-sm rounded-lg bg-white border transition-all duration-200 ${selected ? 'border-primary ring-2 ring-primary/20' : 'border-border'}`}>
      <NodeToolbar isVisible={selected} position={Position.Top} className="flex gap-1 bg-white p-1 rounded-full shadow-lg border border-slate-200 animate-in fade-in zoom-in duration-200">
        <button
          className="p-1.5 hover:bg-slate-100 rounded-full text-slate-600 transition-colors"
          title="Edit Node"
          onClick={() => {
            const node = nodes.find(n => n.id === id);
            if (node) setSelectedNode(node);
          }}
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          className="p-1.5 hover:bg-red-50 rounded-full text-red-500 transition-colors"
          title="Delete Node"
          onClick={() => deleteNode(id)}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
        <button
          className="p-1.5 hover:bg-orange-50 rounded-full text-orange-500 transition-colors"
          title="Disconnect All"
          onClick={() => disconnectNode(id)}
        >
          <Scissors className="w-3.5 h-3.5" />
        </button>
      </NodeToolbar>
      <div className="bg-yellow-500 text-white px-4 py-2 rounded-t-lg flex items-center gap-2">
        <Webhook className="w-4 h-4" />
        <span className="font-semibold text-sm">Webhook</span>
      </div>
      <div className="p-4 space-y-2">
        <div className="flex gap-2">
          <span className="text-xs font-bold bg-slate-100 px-2 py-1 rounded">{data.method || 'POST'}</span>
          <span className="text-xs text-slate-600 truncate flex-1">{data.url || 'https://...'}</span>
        </div>
      </div>
      <Handle type="target" position={Position.Left} className="w-3 h-3 border-2 border-white bg-slate-400" />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col gap-4">
        <div className="relative">
          <Handle type="source" position={Position.Right} id="success" className="w-3 h-3 border-2 border-white bg-green-500 !right-[-6px]" />
          <span className="absolute right-[10px] top-[-8px] text-[10px] text-slate-400">Success</span>
        </div>
        <div className="relative">
          <Handle type="source" position={Position.Right} id="failure" className="w-3 h-3 border-2 border-white bg-red-500 !right-[-6px]" />
          <span className="absolute right-[10px] top-[-8px] text-[10px] text-slate-400">Fail</span>
        </div>
      </div>
    </div>
  );
});

export const GoogleSpreadsheetNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-green-600" icon={FileSpreadsheet} title="Google Sheets">
    <div className="p-4 space-y-1">
      <div className="text-xs text-slate-500">{data.action || 'Append Row'}</div>
      <div className="text-sm font-medium truncate">{data.sheetName || 'Sheet1'}</div>
    </div>
  </NodeWrapper>
));

// --- Catalog ---

export const SetsNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-blue-600" icon={Grid3X3} title="Catalog Sets">
    <TextContent label="Set Header" value={data.headerText} />
  </NodeWrapper>
));

export const ProductNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-purple-600" icon={ShoppingCart} title="Product">
    <div className="p-4 flex gap-3 items-center">
      <div className="w-10 h-10 bg-slate-100 rounded flex items-center justify-center text-slate-400">
        <Image className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{data.productId || 'Product ID'}</div>
        <div className="text-xs text-slate-500 truncate">{data.catalogId || 'Catalog ID'}</div>
      </div>
    </div>
  </NodeWrapper>
));

// --- WhatsApp Flow Integration ---

export const TriggerWhatsAppFlowNode = memo(({ data, selected, id }: NodeProps) => {
  const hasFlow = data.flowId && data.flowName;

  return (
    <NodeWrapper selected={selected} id={id} color="bg-indigo-600" icon={LayoutGrid} title="Trigger WhatsApp Flow">
      <div className="p-4 space-y-3">
        {/* Flow Selection Status */}
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Selected Flow</div>
          {hasFlow ? (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-2">
              <div className="text-sm font-semibold text-indigo-900 truncate">{data.flowName}</div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-indigo-600 font-medium">
                  {data.flowScreenCount || 0} screen{(data.flowScreenCount || 0) !== 1 ? 's' : ''}
                </span>
                {data.fallbackEnabled && (
                  <span className="text-xs bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-medium">
                    Fallback ON
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 border-dashed rounded-lg p-2 text-center">
              <div className="text-xs text-slate-400 italic">No flow selected</div>
            </div>
          )}
        </div>

        {/* Message Preview */}
        <div>
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Message</div>
          <WhatsAppMessagePreview
            bodyText={data.bodyText || ''}
            buttonLabel={data.buttonLabel || 'Open Form'}
            compact={true}
          />
        </div>
      </div>
    </NodeWrapper>
  );
});

// --- LLM Node ---
export const LLMNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-gradient-to-r from-violet-600 to-purple-600" icon={Brain} title="LLM Node">
    <div className="p-4 space-y-3">
      {/* Badges row */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[10px] font-semibold bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full">
          {data.model || 'gemini-2.5-flash'}
        </span>
        {data.sendReply !== false && (
          <span className="text-[10px] font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Sends Reply</span>
        )}
        {data.saveToVariable && (
          <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full truncate max-w-[90px]">
            {`{{${data.saveToVariable}}}`}
          </span>
        )}
      </div>

      {/* System Prompt preview */}
      <div className="bg-violet-50 border border-violet-100 rounded-lg p-2.5">
        <div className="text-[10px] font-semibold text-violet-500 uppercase tracking-wider mb-1">System Prompt</div>
        <div className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
          {data.systemPrompt
            ? data.systemPrompt
            : <span className="italic text-slate-400">No prompt configured…</span>}
        </div>
      </div>

      {/* User Prompt preview (if configured) */}
      {data.userPrompt && (
        <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">User Prompt (Override)</div>
          <div className="text-xs text-slate-600 line-clamp-2 italic leading-relaxed">
            {data.userPrompt}
          </div>
        </div>
      )}

      {/* Max tokens */}
      {data.maxTokens && (
        <div className="flex items-center justify-between text-[10px] text-slate-500">
          <span>Max tokens</span>
          <span className="font-medium text-slate-700">{data.maxTokens}</span>
        </div>
      )}
    </div>
  </NodeWrapper>
));

// --- Keyword Trigger Node ---
export const KeywordTriggerNode = memo(({ data, selected, id }: NodeProps) => (
  <NodeWrapper selected={selected} id={id} color="bg-emerald-600" icon={Zap} title="Keyword Trigger">
    <div className="p-4 space-y-2">
      <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Keywords</div>
      <div className="flex flex-wrap gap-1">
        {data.keywords && data.keywords.length > 0 ? (
          data.keywords.map((kw: string, i: number) => (
            <span key={i} className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
              {kw}
            </span>
          ))
        ) : (
          <span className="text-xs text-slate-400 italic">No keywords configured</span>
        )}
      </div>
    </div>
  </NodeWrapper>
));
