import React from 'react';
import useFlowStore from '../flow/store';
import { X, MessageSquare, Trash2, Mic, Image, Video, FileText, Plus, MoreHorizontal, RefreshCcw, Check, ChevronsUpDown, Search, LayoutGrid, Eye, Zap } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { WhatsAppMessagePreview } from "@/components/whatsapp-flows/WhatsAppMessagePreview";
import { FormattedTextarea } from "@/components/ui/FormattedTextarea";


const MappingField = ({ header, value, onChange, variables }: { header: string, value: string, onChange: (v: string) => void, variables: any[] }) => {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState(value || "");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full h-8 text-xs justify-between bg-white px-2 font-normal border-slate-200 hover:border-slate-300 transition-colors",
            !value && "text-slate-500"
          )}
        >
          <div className="truncate text-left flex-1">
            {value || "Select variable..."}
          </div>
          <ChevronsUpDown className="ml-1 h-3 w-3 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0 shadow-md border-slate-200" align="end">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search or type custom..."
            value={search}
            onValueChange={setSearch}
            className="h-9"
          />
          <CommandList className="max-h-[200px]">
            <CommandEmpty className="p-2 space-y-2">
              <div className="text-[10px] text-slate-500 uppercase font-bold px-2">Custom Value</div>
              <CommandItem
                onSelect={() => {
                  // If what they typed matches a known variable label, wrap it in {{}}
                  const matchingVar = variables.find(v => v.label.toLowerCase() === search.toLowerCase());
                  const finalValue = matchingVar ? matchingVar.value : search;
                  onChange(finalValue);
                  setSearch(finalValue);
                  setOpen(false);
                }}
                className="text-xs cursor-pointer bg-blue-50 text-blue-700"
              >
                <Plus className="mr-2 h-3 w-3" />
                Use "{search}"
              </CommandItem>
            </CommandEmpty>

            <CommandGroup heading="Workflow Variables">
              {variables
                .filter(v => v.label.toLowerCase().includes(search.toLowerCase()) || v.value.toLowerCase().includes(search.toLowerCase()))
                .map((v) => (
                  <CommandItem
                    key={v.value}
                    value={v.label}
                    onSelect={() => {
                      onChange(v.value);
                      setSearch(v.value);
                      setOpen(false);
                    }}
                    className="text-xs cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-3 w-3",
                        value === v.value ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-900">{v.label}</span>
                      <span className="text-[10px] text-slate-500">{v.value}</span>
                    </div>
                  </CommandItem>
                ))}
            </CommandGroup>

            {search && !variables.some(v => v.value === search) && (
              <CommandGroup heading="Manual Override">
                <CommandItem
                  onSelect={() => {
                    const matchingVar = variables.find(v => v.label.toLowerCase() === search.toLowerCase());
                    const finalValue = matchingVar ? matchingVar.value : search;
                    onChange(finalValue);
                    setSearch(finalValue);
                    setOpen(false);
                  }}
                  className="text-xs cursor-pointer"
                >
                  <Plus className="mr-2 h-3 w-3" />
                  Use "{search}"
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export function PropertiesPanel() {
  const { selectedNode, setSelectedNode, updateNodeData, nodes, setNodes, edges, setEdges } = useFlowStore();

  // Fetch WhatsApp Flows for the flow selection dropdown
  const [whatsappFlows, setWhatsappFlows] = React.useState<any[]>([]);
  const [flowsLoading, setFlowsLoading] = React.useState(true);
  const [flowsError, setFlowsError] = React.useState<string | null>(null);

  React.useEffect(() => {
    // Only fetch if we have a whatsappFlows node selected
    if (selectedNode?.type === 'whatsappFlows' || selectedNode?.type === 'triggerWhatsAppFlow') {
      setFlowsLoading(true);
      fetch('/api/whatsapp-flows')
        .then(res => res.json())
        .then(data => {
          setWhatsappFlows(data);
          setFlowsLoading(false);
        })
        .catch(err => {
          setFlowsError('Failed to load flows');
          setFlowsLoading(false);
        });
    }
  }, [selectedNode?.type]);

  // Extract workflow variables
  const workflowVariables = React.useMemo(() => {
    const vars = new Set<string>();
    // Standard variables
    ['name', 'phone', 'email', 'first_name', 'last_name'].forEach(v => vars.add(v));

    // Dynamic variables from nodes
    nodes.forEach(node => {
      if ((node.type === 'question' || node.type === 'buttons' || node.type === 'list' || node.type === 'googleSpreadsheet') && node.data.variable) {
        vars.add(node.data.variable);
      }
    });

    return Array.from(vars).map(v => ({
      label: v,
      value: `{{${v}}}`
    }));
  }, [nodes]);
  const [spreadsheets, setSpreadsheets] = React.useState<any[]>([]);

  // Text formatting logic for WhatsApp message body

  const [worksheets, setWorksheets] = React.useState<any[]>([]);
  const [isLoadingSheets, setIsLoadingSheets] = React.useState(false);
  const [isLoadingWorksheets, setIsLoadingWorksheets] = React.useState(false);
  const [sheetError, setSheetError] = React.useState<string | null>(null);
  const [worksheetError, setWorksheetError] = React.useState<string | null>(null);

  // Fetch Spreadsheets when account is connected
  React.useEffect(() => {
    if (selectedNode?.type === 'googleSpreadsheet' && selectedNode.data.isConnect && selectedNode.data.selectedAccount) {
      setIsLoadingSheets(true);
      setSheetError(null);
      fetch(`/api/google/sheets?email=${selectedNode.data.selectedAccount}`)
        .then(res => {
          console.log("Full Google Sheets API Response:", res);
          return res.json();
        })
        .then(data => {
          console.log("Google Sheets API JSON Data:", data);
          if (data.sheets) {
            setSpreadsheets(data.sheets);
          } else if (data.message) {
            setSheetError(data.message);
          }
        })
        .catch(err => {
          console.error("Error fetching spreadsheets:", err);
          setSheetError(err.message || "Failed to fetch spreadsheets");
        })
        .finally(() => {
          setIsLoadingSheets(false);
        });
    }
  }, [selectedNode?.type, selectedNode?.data.isConnect, selectedNode?.data.selectedAccount]);

  // Fetch Worksheets when a spreadsheet is selected
  React.useEffect(() => {
    if (selectedNode?.type === 'googleSpreadsheet' && selectedNode.data.sheetId && selectedNode.data.selectedAccount) {
      setIsLoadingWorksheets(true);
      setWorksheetError(null);
      fetch(`/api/google/sheets/${selectedNode.data.sheetId}/worksheets?email=${selectedNode.data.selectedAccount}`)
        .then(res => {
          console.log("Full Google Worksheets API Response:", res);
          return res.json();
        })
        .then(data => {
          console.log("Google Worksheets API JSON Data:", data);
          if (data.worksheets) {
            setWorksheets(data.worksheets);
          } else if (data.message) {
            setWorksheetError(data.message);
          }
        })
        .catch(err => {
          console.error("Error fetching worksheets:", err);
          setWorksheetError(err.message || "Failed to fetch worksheets");
        })
        .finally(() => {
          setIsLoadingWorksheets(false);
        });
    }
  }, [selectedNode?.type, selectedNode?.data.sheetId, selectedNode?.data.selectedAccount]);

  if (!selectedNode) return null;

  const handleDeleteNode = () => {
    setNodes(nodes.filter((n) => n.id !== selectedNode.id));
    setEdges(edges.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id));
    setSelectedNode(null);
  };

  const handleChange = (field: string, value: any) => {
    updateNodeData(selectedNode.id, { [field]: value });
  };

  const handleAddOption = () => {
    const currentOptions = selectedNode.data.options || [];
    const newOption = { label: `Option ${currentOptions.length + 1}`, value: `opt_${Date.now()}` };
    updateNodeData(selectedNode.id, { options: [...currentOptions, newOption] });
  };

  const handleUpdateOption = (index: number, value: string) => {
    const currentOptions = [...(selectedNode.data.options || [])];
    currentOptions[index].label = value;
    updateNodeData(selectedNode.id, { options: currentOptions });
  };

  const handleRemoveOption = (index: number) => {
    const currentOptions = [...(selectedNode.data.options || [])];
    currentOptions.splice(index, 1);
    updateNodeData(selectedNode.id, { options: currentOptions });
  };

  return (
    <div className="w-[300px] h-screen bg-white border-l border-border flex flex-col shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)] absolute right-0 top-0 z-20 animate-in slide-in-from-right duration-200">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="font-semibold text-slate-900">Properties</div>
        <button
          onClick={() => setSelectedNode(null)}
          className="p-1 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Common Node ID display (readonly) */}
        <div className="space-y-1">
          <Label className="text-xs text-slate-500 uppercase">Node ID</Label>
          <div className="text-xs font-mono bg-slate-100 p-2 rounded text-slate-600">{selectedNode.id}</div>
        </div>


        {/* --- Keyword Trigger Properties --- */}
        {selectedNode.type === 'keywordTrigger' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Keyword Trigger</Label>
              <Zap className="w-5 h-5 text-emerald-500" />
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-slate-700">Keywords</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      const currentKeywords = selectedNode.data.keywords || [];
                      handleChange('keywords', [...currentKeywords, '']);
                    }}
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add
                  </Button>
                </div>

                <div className="space-y-2">
                  {(selectedNode.data.keywords || []).map((kw: string, idx: number) => (
                    <div key={idx} className="flex gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
                      <Input
                        value={kw}
                        placeholder="e.g. hello, start, info"
                        onChange={(e) => {
                          const newKws = [...selectedNode.data.keywords];
                          newKws[idx] = e.target.value;
                          handleChange('keywords', newKws);
                        }}
                        className="h-9 bg-white border-slate-200"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-slate-400 hover:text-red-500"
                        onClick={() => {
                          const newKws = [...selectedNode.data.keywords];
                          newKws.splice(idx, 1);
                          handleChange('keywords', newKws);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {(!selectedNode.data.keywords || selectedNode.data.keywords.length === 0) && (
                    <div className="text-sm text-slate-400 italic text-center py-4 bg-slate-50 rounded border border-dashed border-slate-200">
                      Add keywords to trigger this flow
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-500 leading-relaxed italic">
                  Tip: Keywords are case-insensitive. If a user message contains any of these keywords, this flow will start automatically.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* --- Send Message Properties --- */}
        {selectedNode.type === 'sendMessage' && (
          <>
            <div className="space-y-3">
              <Label>Message Content</Label>
              <FormattedTextarea
                placeholder="Enter message text... (Supports *bold*, _italic_, ~strike~)"
                value={selectedNode.data.text || ''}
                onChange={(v) => handleChange('text', v)}
                className="resize-none"
              />
            </div>

            <div className="space-y-3">
              <Label>Media Attachment</Label>
              <div className="grid grid-cols-4 gap-2">
                {['none', 'image', 'video', 'document'].map((type) => (
                  <button
                    key={type}
                    onClick={() => handleChange('mediaType', type === 'none' ? undefined : type)}
                    className={`
                      flex flex-col items-center justify-center p-2 rounded border text-xs gap-1 transition-all
                      ${selectedNode.data.mediaType === type || (!selectedNode.data.mediaType && type === 'none')
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-border text-slate-500 hover:bg-slate-50'}
                    `}
                  >
                    {type === 'none' && <X className="w-4 h-4" />}
                    {type === 'image' && <Image className="w-4 h-4" />}
                    {type === 'video' && <Video className="w-4 h-4" />}
                    {type === 'document' && <FileText className="w-4 h-4" />}
                    <span className="capitalize">{type}</span>
                  </button>
                ))}
              </div>

              {selectedNode.data.mediaType && selectedNode.data.mediaType !== 'none' && (
                <div className="space-y-3 mt-3 animate-in fade-in slide-in-from-top-2 duration-200">
                  <Label>Media URL</Label>
                  <Input
                    placeholder="https://example.com/image.png"
                    value={selectedNode.data.media || ''}
                    onChange={(e) => handleChange('media', e.target.value)}
                  />
                  <div className="relative group cursor-pointer">
                    <input
                      type="file"
                      accept={selectedNode.data.mediaType === 'image' ? "image/*" : selectedNode.data.mediaType === 'video' ? "video/*" : ".pdf,.doc,.docx,.txt"}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const url = URL.createObjectURL(file);
                          handleChange('media', url);
                        }
                      }}
                    />
                    <div className="text-center p-4 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50 group-hover:bg-slate-100 transition-colors">
                      <div className="text-xs text-slate-500 flex flex-col items-center gap-1">
                        <Plus className="w-4 h-4" />
                        <span>Upload {selectedNode.data.mediaType}</span>
                        <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">Click to browse</span>
                      </div>
                    </div>
                  </div>
                  {selectedNode.data.media && selectedNode.data.media.startsWith('blob:') && (
                    <div className="text-[10px] text-green-600 flex items-center gap-1 mt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                      Local file loaded
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* --- Question Properties --- */}
        {selectedNode.type === 'question' && (
          <>
            <div className="space-y-3">
              <Label>Question Text</Label>
              <FormattedTextarea
                placeholder="What do you want to ask? (Supports *bold*, _italic_, ~strike~)"
                value={selectedNode.data.question || ''}
                onChange={(v) => handleChange('question', v)}
                minHeight="min-h-[80px]"
              />
            </div>

            <div className="space-y-3">
              <Label>Expected Reply Type</Label>
              <Select onValueChange={(v) => handleChange('expectedReply', v)} value={selectedNode.data.expectedReply || 'text_response'}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="text_response">Text</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="phone">Phone</SelectItem>
                  <SelectItem value="date">Date</SelectItem>
                  <SelectItem value="location">Location</SelectItem>
                  <SelectItem value="media">Media</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label>Save Response In</Label>
              <Input
                placeholder="variable_name"
                value={selectedNode.data.variable || ''}
                onChange={(e) => handleChange('variable', e.target.value)}
              />
              <p className="text-xs text-slate-500">Variable name to store the user's answer</p>
            </div>
          </>
        )}

        {/* --- Buttons Properties --- */}
        {selectedNode.type === 'buttons' && (
          <>
            <div className="space-y-3">
              <Label>Question Text</Label>
              <FormattedTextarea
                placeholder="Ask a question... (Supports *bold*, _italic_, ~strike~)"
                value={selectedNode.data.question || ''}
                onChange={(v) => handleChange('question', v)}
                minHeight="min-h-[80px]"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Buttons (Max 3)</Label>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    const currentButtons = selectedNode.data.buttons || [];
                    if (currentButtons.length < 3) {
                      const newBtn = { label: `Button ${currentButtons.length + 1}`, id: `btn_${Date.now()}` };
                      handleChange('buttons', [...currentButtons, newBtn]);
                    }
                  }}
                  disabled={(selectedNode.data.buttons?.length || 0) >= 3}
                >
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              <div className="space-y-2">
                {(selectedNode.data.buttons || []).map((btn: any, idx: number) => (
                  <div key={idx} className="flex gap-2">
                    <Input
                      value={btn.label}
                      onChange={(e) => {
                        const newBtns = [...selectedNode.data.buttons];
                        newBtns[idx].label = e.target.value;
                        handleChange('buttons', newBtns);
                      }}
                      className="h-9"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-slate-400 hover:text-red-500"
                      onClick={() => {
                        const newBtns = [...selectedNode.data.buttons];
                        newBtns.splice(idx, 1);
                        handleChange('buttons', newBtns);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {(!selectedNode.data.buttons || selectedNode.data.buttons.length === 0) && (
                  <div className="text-sm text-slate-400 italic text-center py-2 bg-slate-50 rounded border border-dashed">
                    No buttons defined
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* --- Condition Properties --- */}
        {selectedNode.type === 'condition' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Set a condition</Label>
              <div className="text-xs text-blue-600 font-medium cursor-pointer hover:underline italic">How to use</div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-slate-700">Set the condition(s)</Label>
                {(selectedNode.data.conditions || [{ id: '1', variable: '', operator: 'eq', value: '' }]).map((cond: any, idx: number) => (
                  <div key={cond.id || idx} className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3 relative group shadow-sm transition-all hover:border-slate-300">

                    {/* Variable Row */}
                    <div className="flex items-center gap-3">
                      <div className="w-6 flex-shrink-0 flex justify-center">
                        <div className="w-5 h-5 rounded-full bg-slate-700 text-white flex items-center justify-center text-[10px] font-bold">?</div>
                      </div>
                      <div className="text-sm font-bold text-slate-700">IF</div>
                      <div className="flex-1 relative">
                        <Input
                          placeholder="Type value or select a variable"
                          className="h-10 pr-24 bg-white border-slate-200 focus-visible:ring-offset-0 focus-visible:ring-green-500"
                          value={cond.variable}
                          onChange={(e) => {
                            const newConds = [...(selectedNode.data.conditions || [{ id: '1', variable: '', operator: 'eq', value: '' }])];
                            newConds[idx].variable = e.target.value;
                            handleChange('conditions', newConds);
                          }}
                        />
                        <Button
                          className="absolute right-1 top-1 h-8 bg-green-500 hover:bg-green-600 text-white text-xs font-medium px-3 rounded"
                          size="sm"
                        >
                          Variables
                        </Button>
                      </div>
                    </div>

                    {/* Operator Row */}
                    <Select
                      value={cond.operator}
                      onValueChange={(v) => {
                        const newConds = [...(selectedNode.data.conditions || [{ id: '1', variable: '', operator: 'eq', value: '' }])];
                        newConds[idx].operator = v;
                        handleChange('conditions', newConds);
                      }}
                    >
                      <SelectTrigger className="h-10 bg-white border-slate-200 focus:ring-green-500">
                        <SelectValue placeholder="Equal to" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="eq">Equal to</SelectItem>
                        <SelectItem value="neq">Not equal to</SelectItem>
                        <SelectItem value="contains">Contains</SelectItem>
                        <SelectItem value="not_contains">Does not contain</SelectItem>
                        <SelectItem value="starts_with">Starts with</SelectItem>
                        <SelectItem value="not_starts_with">Does not start with</SelectItem>
                        <SelectItem value="gt">Greater than</SelectItem>
                        <SelectItem value="lt">Less than</SelectItem>
                      </SelectContent>
                    </Select>

                    {/* Value Row */}
                    <div className="relative">
                      <Input
                        placeholder="Type a value"
                        className="h-10 pr-24 bg-white border-slate-200 focus-visible:ring-offset-0 focus-visible:ring-green-500"
                        value={cond.value}
                        onChange={(e) => {
                          const newConds = [...(selectedNode.data.conditions || [{ id: '1', variable: '', operator: 'eq', value: '' }])];
                          newConds[idx].value = e.target.value;
                          handleChange('conditions', newConds);
                        }}
                      />
                      <Button
                        className="absolute right-1 top-1 h-8 bg-green-500 hover:bg-green-600 text-white text-xs font-medium px-3 rounded"
                        size="sm"
                      >
                        Variables
                      </Button>
                    </div>

                    {/* Delete Condition Button */}
                    <Button
                      variant="outline"
                      className="w-full text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600 h-9 text-sm font-normal mt-2"
                      onClick={() => {
                        const newConds = [...selectedNode.data.conditions];
                        newConds.splice(idx, 1);
                        handleChange('conditions', newConds);
                      }}
                    >
                      Delete condition
                    </Button>
                  </div>
                ))}
              </div>

              <Button
                variant="outline"
                className="w-full text-green-600 border-green-500 border-dashed hover:bg-green-50 hover:text-green-700 h-10 font-medium"
                onClick={() => {
                  const current = selectedNode.data.conditions || [{ id: '1', variable: '', operator: 'eq', value: '' }];
                  handleChange('conditions', [...current, { id: Date.now().toString(), variable: '', operator: 'eq', value: '' }]);
                }}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Condition
              </Button>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <Label className="font-semibold text-slate-800">Match Logic</Label>
              <Select onValueChange={(v) => handleChange('matchLogic', v)} value={selectedNode.data.matchLogic || 'AND'}>
                <SelectTrigger className="h-10 bg-slate-50 border-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AND">Match All (AND)</SelectItem>
                  <SelectItem value="OR">Match Any (OR)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {/* --- List/Condition Properties --- */}
        {selectedNode.type === 'list' && (
          <>
            <div className="space-y-3">
              <Label>Question Text</Label>
              <FormattedTextarea
                placeholder="Ask a question... (Supports *bold*, _italic_, ~strike~)"
                value={selectedNode.data.question || ''}
                onChange={(v) => handleChange('question', v)}
                minHeight="min-h-[80px]"
              />
            </div>

            <div className="space-y-3">
              <Label>List Title</Label>
              <Input
                placeholder="List Header"
                value={selectedNode.data.title || ''}
                onChange={(e) => handleChange('title', e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <Label>Action Button Label</Label>
              <Input
                placeholder="Select Option"
                value={selectedNode.data.actionButton || ''}
                onChange={(e) => handleChange('actionButton', e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>List Items (Max 10)</Label>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={handleAddOption}
                  disabled={(selectedNode.data.options?.length || 0) >= 10}
                >
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>

              <div className="space-y-2">
                {(selectedNode.data.options || []).map((option: any, idx: number) => (
                  <div key={idx} className="flex gap-2 items-start">
                    <div className="flex-1 space-y-1">
                      <Input
                        value={option.label}
                        placeholder="Item Title"
                        onChange={(e) => handleUpdateOption(idx, e.target.value)} // Note: handleUpdateOption currently updates label only
                        className="h-8 text-xs"
                      />
                      <Input
                        value={option.description || ''}
                        placeholder="Description (Optional)"
                        onChange={(e) => {
                          const currentOptions = [...(selectedNode.data.options || [])];
                          currentOptions[idx].description = e.target.value;
                          handleChange('options', currentOptions);
                        }}
                        className="h-7 text-[10px]"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-slate-400 hover:text-red-500 mt-1"
                      onClick={() => handleRemoveOption(idx)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {(!selectedNode.data.options || selectedNode.data.options.length === 0) && (
                  <div className="text-sm text-slate-400 italic text-center py-2 bg-slate-50 rounded border border-dashed">
                    No items defined
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* --- AI Assist --- */}
        {selectedNode.type === 'aiAssist' && (
          <div className="space-y-3">
            <Label>Prompt / Instruction</Label>
            <FormattedTextarea
              placeholder="Enter AI instructions... (Supports *bold*, _italic_, ~strike~)"
              value={selectedNode.data.prompt || ''}
              onChange={(v) => handleChange('prompt', v)}
              minHeight="min-h-[100px]"
            />
          </div>
        )}

        {/* --- Subscribe/Unsubscribe --- */}
        {(selectedNode.type === 'subscribe' || selectedNode.type === 'unsubscribe') && (
          <div className="p-4 bg-slate-50 rounded text-center text-sm text-slate-500">
            No configuration needed for this node.
          </div>
        )}

        {/* --- Update Attribute --- */}
        {selectedNode.type === 'updateAttribute' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Update Attribute</Label>
              <div className="text-xs text-blue-600 font-medium cursor-pointer hover:underline italic">How to use</div>
            </div>

            <div className="space-y-4">
              {/* Helper to get available variables from the flow */}
              {(() => {
                const flowVariables = nodes
                  .filter((n) => n.type === 'question' && n.data.variable)
                  .map((n) => n.data.variable);

                const standardAttributes = ['name', 'phone', 'email', 'city', 'company', 'first_name', 'last_name'];

                return (selectedNode.data.attributes || [{ key: '', value: '' }]).map((attr: any, idx: number) => {
                  const isStandard = standardAttributes.includes(attr.key);
                  const selectValue = isStandard ? attr.key : (attr.key ? 'custom_mode' : '');
                  // If key is empty, it might be new. Default to 'custom_mode' if not finding match? 
                  // Or better: if key is empty, let them pick. 
                  // If key is not standard and not empty, it's custom.

                  return (
                    <div key={idx} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm space-y-4 relative group hover:border-slate-300 transition-colors">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold text-slate-700">Attribute ({idx + 1}/10)</Label>
                        <button
                          className="text-slate-400 hover:text-red-500"
                          onClick={() => {
                            const newAttrs = [...(selectedNode.data.attributes || [{ key: '', value: '' }])];
                            newAttrs.splice(idx, 1);
                            handleChange('attributes', newAttrs);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Attribute Key (Dropdown + Custom Input) */}
                      <div className="space-y-1.5 relative">
                        <Select
                          value={standardAttributes.includes(attr.key) ? attr.key : 'custom_mode'}
                          onValueChange={(v) => {
                            const newAttrs = [...(selectedNode.data.attributes || [{ key: '', value: '' }])];
                            if (v === 'custom_mode') {
                              // Switch to custom mode: keep existing if custom, or clear if it was standard
                              if (standardAttributes.includes(attr.key)) {
                                newAttrs[idx].key = '';
                              }
                              // If it was already custom (not in list), keep it.
                            } else {
                              newAttrs[idx].key = v;
                            }
                            handleChange('attributes', newAttrs);
                          }}
                        >
                          <SelectTrigger className="h-10 bg-white border-slate-200">
                            <SelectValue placeholder="Select or type attribute" />
                          </SelectTrigger>
                          <SelectContent>
                            <div className="px-2 py-1.5 text-xs font-semibold text-slate-500">Contact Attributes</div>
                            <SelectItem value="name">Name</SelectItem>
                            <SelectItem value="phone">Phone</SelectItem>
                            <SelectItem value="email">Email</SelectItem>
                            <SelectItem value="city">City</SelectItem>
                            <SelectItem value="first_name">First Name</SelectItem>
                            <SelectItem value="last_name">Last Name</SelectItem>
                            <SelectItem value="company">Company</SelectItem>
                            <div className="border-t my-1"></div>
                            <SelectItem value="custom_mode">Custom Attribute...</SelectItem>
                          </SelectContent>
                        </Select>

                        {/* Show Input if Custom Mode (not standard) */}
                        {(!standardAttributes.includes(attr.key)) && (
                          <Input
                            placeholder="Enter attribute name (e.g. user_id)"
                            className="mt-2 h-9 bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                            value={attr.key}
                            onChange={(e) => {
                              const newAttrs = [...(selectedNode.data.attributes || [{ key: '', value: '' }])];
                              newAttrs[idx].key = e.target.value;
                              handleChange('attributes', newAttrs);
                            }}
                          />
                        )}
                      </div>

                      {/* Attribute Value */}
                      <div className="space-y-1.5 relative">
                        <Input
                          placeholder="{{ Type value or select a variable }}"
                          className="h-10 bg-white border-slate-200 pr-8"
                          value={attr.value}
                          onChange={(e) => {
                            const newAttrs = [...(selectedNode.data.attributes || [{ key: '', value: '' }])];
                            newAttrs[idx].value = e.target.value;
                            handleChange('attributes', newAttrs);
                          }}
                        />

                        {/* Variable Picker Trigger and Popover */}
                        <div className="relative flex justify-end">
                          <div className="group/picker relative">
                            <span className="text-xs text-blue-600 font-medium cursor-pointer hover:underline select-none block py-1">
                              Or click here to select variables
                            </span>

                            {/* Hover/Focus popover - Using simplified CSS hover for now or absolute positioning */}
                            <div className="hidden group-hover/picker:block absolute right-0 bottom-full mb-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl z-50 animate-in fade-in slide-in-from-bottom-2">
                              <div className="p-2 border-b border-slate-100 bg-slate-50 rounded-t-lg">
                                <div className="text-xs font-semibold text-slate-500">Available Variables</div>
                              </div>
                              <div className="max-h-48 overflow-y-auto p-1">
                                {flowVariables.length > 0 ? (
                                  flowVariables.map((v: string) => (
                                    <button
                                      key={v}
                                      className="w-full text-left px-3 py-2 text-xs hover:bg-green-50 hover:text-green-700 rounded-md transition-colors flex items-center gap-2"
                                      onClick={() => {
                                        const newAttrs = [...(selectedNode.data.attributes || [{ key: '', value: '' }])];
                                        newAttrs[idx].value = (newAttrs[idx].value || '') + ` {{${v}}} `;
                                        handleChange('attributes', newAttrs);
                                      }}
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                                      {v}
                                    </button>
                                  ))
                                ) : (
                                  <div className="px-3 py-2 text-xs text-slate-400 italic">
                                    No variables found in flow. Add 'Question' nodes first.
                                  </div>
                                )}
                                <div className="border-t border-slate-100 my-1"></div>
                                <div className="px-2 py-1 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">System</div>
                                {['first_incoming_message', 'phone_number'].map(sys => (
                                  <button
                                    key={sys}
                                    className="w-full text-left px-3 py-2 text-xs hover:bg-blue-50 hover:text-blue-700 rounded-md transition-colors flex items-center gap-2"
                                    onClick={() => {
                                      const newAttrs = [...(selectedNode.data.attributes || [{ key: '', value: '' }])];
                                      newAttrs[idx].value = (newAttrs[idx].value || '') + ` {{${sys}}} `;
                                      handleChange('attributes', newAttrs);
                                    }}
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                    {sys}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                });
              })()}

              <Button
                variant="outline"
                className="w-full text-green-600 border-green-500 border-dashed hover:bg-green-50 hover:text-green-700 h-10 font-medium"
                onClick={() => {
                  const current = selectedNode.data.attributes || [{ key: '', value: '' }];
                  if (current.length < 10) {
                    handleChange('attributes', [...current, { key: '', value: '' }]);
                  }
                }}
                disabled={(selectedNode.data.attributes || []).length >= 10}
              >
                <Plus className="w-4 h-4 mr-2" />
                Update another attribute
              </Button>
            </div>

            {/* Footer Buttons */}
            <div className="flex gap-3 pt-6 mt-4">
              <Button
                variant="outline"
                className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-50"
                onClick={() => setSelectedNode(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                onClick={() => setSelectedNode(null)}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {/* --- Set Tags --- */}
        {selectedNode.type === 'setTags' && (
          <div className="space-y-3">
            <Label>Tags (comma separated)</Label>
            <Input
              placeholder="hot_lead, new_user"
              value={(selectedNode.data.tags || []).join(', ')}
              onChange={(e) => handleChange('tags', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
            />
          </div>
        )}

        {/* --- Assign Team --- */}
        {selectedNode.type === 'assignTeam' && (
          <div className="space-y-3">
            <Label>Select Team</Label>
            <Select onValueChange={(v) => handleChange('team', v)} value={selectedNode.data.team}>
              <SelectTrigger><SelectValue placeholder="Select team" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sales">Sales Team</SelectItem>
                <SelectItem value="support">Support Team</SelectItem>
                <SelectItem value="engineering">Engineering</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* --- Assign User --- */}
        {selectedNode.type === 'assignUser' && (
          <div className="space-y-3">
            <Label>Select Agent</Label>
            <Select onValueChange={(v) => handleChange('user', v)} value={selectedNode.data.user}>
              <SelectTrigger><SelectValue placeholder="Select agent" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="john">John Doe</SelectItem>
                <SelectItem value="jane">Jane Smith</SelectItem>
                <SelectItem value="bot">Automated Bot</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* --- Trigger Chatbot --- */}
        {selectedNode.type === 'triggerChatbot' && (
          <div className="space-y-3">
            <Label>Select Flow</Label>
            <Select onValueChange={(v) => handleChange('flowId', v)} value={selectedNode.data.flowId}>
              <SelectTrigger><SelectValue placeholder="Select flow" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="welcome_flow">Welcome Flow</SelectItem>
                <SelectItem value="sales_qualify">Sales Qualification</SelectItem>
                <SelectItem value="support_triage">Support Triage</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* --- Update Chat Status --- */}
        {selectedNode.type === 'updateChatStatus' && (
          <div className="space-y-3">
            <Label>Chat Status</Label>
            <div className="flex flex-col gap-2">
              {['open', 'resolved', 'pending'].map(status => (
                <div key={status} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="status"
                    checked={selectedNode.data.status === status}
                    onChange={() => handleChange('status', status)}
                    className="w-4 h-4 text-primary"
                  />
                  <span className="capitalize text-sm">{status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- Template --- */}
        {selectedNode.type === 'template' && (
          <div className="space-y-3">
            <Label>Select Template</Label>
            <Select onValueChange={(v) => handleChange('templateName', v)} value={selectedNode.data.templateName}>
              <SelectTrigger><SelectValue placeholder="Select template" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="welcome_msg">Welcome Message</SelectItem>
                <SelectItem value="order_confirm">Order Confirmation</SelectItem>
                <SelectItem value="ship_update">Shipping Update</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* --- Time Delay --- */}
        {selectedNode.type === 'timeDelay' && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={selectedNode.data.delayAmount || 0}
                  onChange={(e) => handleChange('delayAmount', parseInt(e.target.value))}
                />
              </div>
              <div className="w-[120px]">
                <Label>Unit</Label>
                <Select onValueChange={(v) => handleChange('delayUnit', v)} value={selectedNode.data.delayUnit || 'Minutes'}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Minutes">Minutes</SelectItem>
                    <SelectItem value="Hours">Hours</SelectItem>
                    <SelectItem value="Days">Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* --- Trigger WhatsApp Flow (Production-Grade) --- */}
        {selectedNode.type === 'triggerWhatsAppFlow' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">WhatsApp Flow Configuration</Label>
              <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-6">
              {/* SECTION 1: MESSAGE CONFIGURATION */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-600" />
                  <Label className="text-sm font-semibold text-slate-700">Message Configuration</Label>
                </div>

                {/* Header Text */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Header Text (Optional)</Label>
                    <span className="text-xs text-slate-400">
                      {(selectedNode.data.headerText || '').length}/60
                    </span>
                  </div>
                  <Input
                    placeholder="e.g., Customer Survey"
                    value={selectedNode.data.headerText || ''}
                    onChange={(e) => {
                      if (e.target.value.length <= 60) {
                        handleChange('headerText', e.target.value);
                      }
                    }}
                    className="bg-white border-slate-200"
                  />
                  <p className="text-xs text-slate-500">Supports variables: {'{{'} variable {'}}'} and emojis 😊</p>
                </div>

                {/* Body Text */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Body Text <span className="text-red-500">*</span></Label>

                  </div>
                  <FormattedTextarea
                    placeholder="Enter your message here... Supports *bold*, _italic_, ~strikethrough~"
                    value={selectedNode.data.bodyText || ''}
                    onChange={(v) => handleChange('bodyText', v)}
                    minHeight="min-h-[100px]"
                    className="bg-white border-slate-200"
                  />
                  {!selectedNode.data.bodyText?.trim() && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-500"></span>
                      Body text is required
                    </p>
                  )}

                  {/* Variable Picker */}
                  <div className="relative">
                    <div className="group/picker relative inline-block">
                      <span className="text-xs text-blue-600 font-medium cursor-pointer hover:underline select-none">
                        Insert variable
                      </span>
                      <div className="hidden group-hover/picker:block absolute left-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl z-50 animate-in fade-in slide-in-from-top-2">
                        <div className="p-2 border-b border-slate-100 bg-slate-50 rounded-t-lg">
                          <div className="text-xs font-semibold text-slate-500">Available Variables</div>
                        </div>
                        <div className="max-h-48 overflow-y-auto p-1">
                          {(() => {
                            const flowVariables = nodes
                              .filter((n) => n.type === 'question' && n.data.variable)
                              .map((n) => n.data.variable);
                            return flowVariables.length > 0 ? (
                              flowVariables.map((v: string) => (
                                <button
                                  key={v}
                                  className="w-full text-left px-3 py-2 text-xs hover:bg-green-50 hover:text-green-700 rounded-md transition-colors flex items-center gap-2"
                                  onClick={() => {
                                    const current = selectedNode.data.bodyText || '';
                                    handleChange('bodyText', current + ` {{${v}}} `);
                                  }}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                                  {v}
                                </button>
                              ))
                            ) : (
                              <div className="px-3 py-2 text-xs text-slate-400 italic">
                                No variables found. Add Question nodes first.
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Text */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Footer Text (Optional)</Label>
                    <span className="text-xs text-slate-400">
                      {(selectedNode.data.footerText || '').length}/60
                    </span>
                  </div>
                  <Input
                    placeholder="e.g., Powered by YourBrand"
                    value={selectedNode.data.footerText || ''}
                    onChange={(e) => {
                      if (e.target.value.length <= 60) {
                        handleChange('footerText', e.target.value);
                      }
                    }}
                    className="bg-white border-slate-200"
                  />
                </div>

                {/* Button Label */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Button Label <span className="text-red-500">*</span></Label>
                    <span className="text-xs text-slate-400">
                      {(selectedNode.data.buttonLabel || '').length}/20
                    </span>
                  </div>
                  <Input
                    placeholder="e.g., Open Form"
                    value={selectedNode.data.buttonLabel || ''}
                    onChange={(e) => {
                      if (e.target.value.length <= 20) {
                        handleChange('buttonLabel', e.target.value);
                      }
                    }}
                    className="bg-white border-slate-200"
                  />
                  {!selectedNode.data.buttonLabel?.trim() && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-500"></span>
                      Button label is required
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* SECTION 2: FLOW SELECTION */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-indigo-600" />
                  <Label className="text-sm font-semibold text-slate-700">Flow Selection</Label>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Select WhatsApp Flow <span className="text-red-500">*</span></Label>


                  <Select
                    value={selectedNode.data.flowId || ''}
                    onValueChange={(v) => {
                      const selectedFlow = whatsappFlows.find(f => f.id === v);
                      if (selectedFlow) {
                        handleChange('flowId', v);
                        handleChange('flowName', selectedFlow.name);
                        handleChange('flowScreenCount', selectedFlow.screens?.length || 0);
                        handleChange('flowLastUpdated', selectedFlow.updatedAt);
                      }
                    }}
                  >
                    <SelectTrigger className="bg-white border-slate-200">
                      <SelectValue placeholder={flowsLoading ? "Loading flows..." : "Choose a flow..."} />
                    </SelectTrigger>
                    <SelectContent>
                      {flowsLoading ? (
                        <SelectItem value="loading" disabled>Loading...</SelectItem>
                      ) : flowsError ? (
                        <SelectItem value="error" disabled className="text-red-500">{flowsError}</SelectItem>
                      ) : whatsappFlows.length > 0 ? (
                        whatsappFlows.map((flow) => (
                          <SelectItem key={flow.id} value={flow.id}>
                            <div className="flex flex-col">
                              <span className="font-medium">{flow.name}</span>
                              <span className="text-xs text-slate-500">
                                {flow.screens?.length || 0} screens • Updated {new Date(flow.updatedAt).toLocaleDateString()}
                              </span>
                            </div>
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="none" disabled>No flows found</SelectItem>
                      )}
                    </SelectContent>
                  </Select>

                  {!selectedNode.data.flowId && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-500"></span>
                      Please select a WhatsApp Flow
                    </p>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => window.open('/whatsapp-flows', '_blank')}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Create New Flow
                  </Button>

                </div>
              </div>

              <Separator />

              {/* SECTION 3: FALLBACK CONFIGURATION */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <RefreshCcw className="w-4 h-4 text-orange-600" />
                    <Label className="text-sm font-semibold text-slate-700">Fallback System</Label>
                  </div>
                  <Switch
                    checked={selectedNode.data.fallbackEnabled || false}
                    onCheckedChange={(c) => handleChange('fallbackEnabled', c)}
                  />
                </div>

                {selectedNode.data.fallbackEnabled && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-1 bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <p className="text-xs text-orange-700">
                      Fallback triggers when user ignores flow, exits flow, or sends unrelated message.
                    </p>

                    {/* Fallback Message */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Fallback Message</Label>
                      <Textarea
                        placeholder="e.g., It looks like you didn't complete the form. Would you like to try again?"
                        value={selectedNode.data.fallbackMessage || ''}
                        onChange={(e) => handleChange('fallbackMessage', e.target.value)}
                        className="min-h-[60px] bg-white border-orange-200"
                      />
                    </div>

                    {/* Retry Count */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Retry Count</Label>
                      <Select
                        value={String(selectedNode.data.retryCount || 1)}
                        onValueChange={(v) => handleChange('retryCount', v === 'unlimited' ? 'unlimited' : parseInt(v))}
                      >
                        <SelectTrigger className="bg-white border-orange-200">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 time</SelectItem>
                          <SelectItem value="2">2 times</SelectItem>
                          <SelectItem value="3">3 times</SelectItem>
                          <SelectItem value="unlimited">Unlimited</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Retry Delay */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Retry Delay</Label>
                      <Select
                        value={selectedNode.data.retryDelay || 'immediate'}
                        onValueChange={(v) => handleChange('retryDelay', v)}
                      >
                        <SelectTrigger className="bg-white border-orange-200">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="immediate">Immediate</SelectItem>
                          <SelectItem value="5min">5 minutes</SelectItem>
                          <SelectItem value="1hr">1 hour</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Custom Delay */}
                    {selectedNode.data.retryDelay === 'custom' && (
                      <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1">
                        <Label className="text-sm font-medium text-slate-700">Custom Delay (minutes)</Label>
                        <Input
                          type="number"
                          min="1"
                          placeholder="e.g., 30"
                          value={selectedNode.data.customRetryDelay || ''}
                          onChange={(e) => handleChange('customRetryDelay', parseInt(e.target.value) || 0)}
                          className="bg-white border-orange-200"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Separator />

              {/* SECTION 4: PREVIEW */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-indigo-600" />
                  <Label className="text-sm font-semibold text-slate-700">Message Preview</Label>
                </div>


                <WhatsAppMessagePreview
                  headerText={selectedNode.data.headerText}
                  bodyText={selectedNode.data.bodyText || 'Please complete this form to continue.'}
                  footerText={selectedNode.data.footerText}
                  buttonLabel={selectedNode.data.buttonLabel || 'Open Form'}
                />

              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex gap-3 pt-6 mt-6 border-t">
              <Button
                variant="outline"
                className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-50"
                onClick={() => setSelectedNode(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                onClick={() => {
                  // Validate before closing
                  const errors = [];
                  if (!selectedNode.data.bodyText?.trim()) errors.push('Body text is required');
                  if (!selectedNode.data.buttonLabel?.trim()) errors.push('Button label is required');
                  if (!selectedNode.data.flowId) errors.push('Please select a flow');

                  if (errors.length > 0) {
                    alert('Please fix the following errors:\n\n' + errors.join('\n'));
                  } else {
                    setSelectedNode(null);
                  }
                }}
              >
                Save Configuration
              </Button>
            </div>
          </div>
        )}

        {/* --- WhatsApp Flow (Production-Grade) --- */}
        {selectedNode.type === 'whatsappFlows' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">WhatsApp Flow Configuration</Label>
              <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-6">
              {/* SECTION 1: MESSAGE CONFIGURATION */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-green-600" />
                  <Label className="text-sm font-semibold text-slate-700">Message Configuration</Label>
                </div>

                {/* Header Text */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Header Text (Optional)</Label>
                    <span className="text-xs text-slate-400">
                      {(selectedNode.data.headerText || '').length}/60
                    </span>
                  </div>
                  <Input
                    placeholder="e.g., Customer Survey"
                    value={selectedNode.data.headerText || ''}
                    onChange={(e) => {
                      if (e.target.value.length <= 60) {
                        handleChange('headerText', e.target.value);
                      }
                    }}
                    className="bg-white border-slate-200"
                  />
                  <p className="text-xs text-slate-500">Supports variables: {'{{'} variable {'}}'} and emojis 😊</p>
                </div>

                {/* Body Text */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Body Text <span className="text-red-500">*</span></Label>

                  </div>
                  <FormattedTextarea
                    placeholder="Enter your message here... Supports *bold*, _italic_, ~strikethrough~"
                    value={selectedNode.data.bodyText || ''}
                    onChange={(v) => handleChange('bodyText', v)}
                    minHeight="min-h-[100px]"
                    className="bg-white border-slate-200"
                  />
                  {!selectedNode.data.bodyText?.trim() && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-500"></span>
                      Body text is required
                    </p>
                  )}

                  {/* Variable Picker */}
                  <div className="relative">
                    <div className="group/picker relative inline-block">
                      <span className="text-xs text-blue-600 font-medium cursor-pointer hover:underline select-none">
                        Insert variable
                      </span>
                      <div className="hidden group-hover/picker:block absolute left-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl z-50 animate-in fade-in slide-in-from-top-2">
                        <div className="p-2 border-b border-slate-100 bg-slate-50 rounded-t-lg">
                          <div className="text-xs font-semibold text-slate-500">Available Variables</div>
                        </div>
                        <div className="max-h-48 overflow-y-auto p-1">
                          {(() => {
                            const flowVariables = nodes
                              .filter((n) => n.type === 'question' && n.data.variable)
                              .map((n) => n.data.variable);
                            return flowVariables.length > 0 ? (
                              flowVariables.map((v: string) => (
                                <button
                                  key={v}
                                  className="w-full text-left px-3 py-2 text-xs hover:bg-green-50 hover:text-green-700 rounded-md transition-colors flex items-center gap-2"
                                  onClick={() => {
                                    const current = selectedNode.data.bodyText || '';
                                    handleChange('bodyText', current + ` {{${v}}} `);
                                  }}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                                  {v}
                                </button>
                              ))
                            ) : (
                              <div className="px-3 py-2 text-xs text-slate-400 italic">
                                No variables found. Add Question nodes first.
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Text */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Footer Text (Optional)</Label>
                    <span className="text-xs text-slate-400">
                      {(selectedNode.data.footerText || '').length}/60
                    </span>
                  </div>
                  <Input
                    placeholder="e.g., Powered by YourBrand"
                    value={selectedNode.data.footerText || ''}
                    onChange={(e) => {
                      if (e.target.value.length <= 60) {
                        handleChange('footerText', e.target.value);
                      }
                    }}
                    className="bg-white border-slate-200"
                  />
                </div>

                {/* Button Label */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-slate-700">Button Label <span className="text-red-500">*</span></Label>
                    <span className="text-xs text-slate-400">
                      {(selectedNode.data.buttonLabel || '').length}/20
                    </span>
                  </div>
                  <Input
                    placeholder="e.g., Open Form"
                    value={selectedNode.data.buttonLabel || ''}
                    onChange={(e) => {
                      if (e.target.value.length <= 20) {
                        handleChange('buttonLabel', e.target.value);
                      }
                    }}
                    className="bg-white border-slate-200"
                  />
                  {!selectedNode.data.buttonLabel?.trim() && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-500"></span>
                      Button label is required
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* SECTION 2: FLOW SELECTION */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-green-600" />
                  <Label className="text-sm font-semibold text-slate-700">Flow Selection</Label>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-slate-700">Select WhatsApp Flow <span className="text-red-500">*</span></Label>


                  <Select
                    value={selectedNode.data.flowId || ''}
                    onValueChange={(v) => {
                      const selectedFlow = whatsappFlows.find(f => f.id === v);
                      if (selectedFlow) {
                        handleChange('flowId', v);
                        handleChange('flowName', selectedFlow.name);
                        handleChange('flowScreenCount', selectedFlow.screens?.length || 0);
                        handleChange('flowLastUpdated', selectedFlow.updatedAt);
                      }
                    }}
                  >
                    <SelectTrigger className="bg-white border-slate-200">
                      <SelectValue placeholder={flowsLoading ? "Loading flows..." : "Choose a flow..."} />
                    </SelectTrigger>
                    <SelectContent>
                      {flowsLoading ? (
                        <SelectItem value="loading" disabled>Loading...</SelectItem>
                      ) : flowsError ? (
                        <SelectItem value="error" disabled className="text-red-500">{flowsError}</SelectItem>
                      ) : whatsappFlows.length > 0 ? (
                        whatsappFlows.map((flow) => (
                          <SelectItem key={flow.id} value={flow.id}>
                            <div className="flex flex-col">
                              <span className="font-medium">{flow.name}</span>
                              <span className="text-xs text-slate-500">
                                {flow.screens?.length || 0} screens • Updated {new Date(flow.updatedAt).toLocaleDateString()}
                              </span>
                            </div>
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="none" disabled>No flows found</SelectItem>
                      )}
                    </SelectContent>
                  </Select>

                  {!selectedNode.data.flowId && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-500"></span>
                      Please select a WhatsApp Flow
                    </p>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => window.open('/whatsapp-flows', '_blank')}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Create New Flow
                  </Button>

                </div>
              </div>

              <Separator />

              {/* SECTION 3: FALLBACK CONFIGURATION */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <RefreshCcw className="w-4 h-4 text-orange-600" />
                    <Label className="text-sm font-semibold text-slate-700">Fallback System</Label>
                  </div>
                  <Switch
                    checked={selectedNode.data.fallbackEnabled || false}
                    onCheckedChange={(c) => handleChange('fallbackEnabled', c)}
                  />
                </div>

                {selectedNode.data.fallbackEnabled && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-1 bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <p className="text-xs text-orange-700">
                      Fallback triggers when user ignores flow, exits flow, or sends unrelated message.
                    </p>

                    {/* Fallback Message */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Fallback Message</Label>
                      <Textarea
                        placeholder="e.g., It looks like you didn't complete the form. Would you like to try again?"
                        value={selectedNode.data.fallbackMessage || ''}
                        onChange={(e) => handleChange('fallbackMessage', e.target.value)}
                        className="min-h-[60px] bg-white border-orange-200"
                      />
                    </div>

                    {/* Retry Count */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Retry Count</Label>
                      <Select
                        value={String(selectedNode.data.retryCount || 1)}
                        onValueChange={(v) => handleChange('retryCount', v === 'unlimited' ? 'unlimited' : parseInt(v))}
                      >
                        <SelectTrigger className="bg-white border-orange-200">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 time</SelectItem>
                          <SelectItem value="2">2 times</SelectItem>
                          <SelectItem value="3">3 times</SelectItem>
                          <SelectItem value="unlimited">Unlimited</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Retry Delay */}
                    <div className="space-y-1.5">
                      <Label className="text-sm font-medium text-slate-700">Retry Delay</Label>
                      <Select
                        value={selectedNode.data.retryDelay || 'immediate'}
                        onValueChange={(v) => handleChange('retryDelay', v)}
                      >
                        <SelectTrigger className="bg-white border-orange-200">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="immediate">Immediate</SelectItem>
                          <SelectItem value="5min">5 minutes</SelectItem>
                          <SelectItem value="1hr">1 hour</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Custom Delay */}
                    {selectedNode.data.retryDelay === 'custom' && (
                      <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1">
                        <Label className="text-sm font-medium text-slate-700">Custom Delay (minutes)</Label>
                        <Input
                          type="number"
                          min="1"
                          placeholder="e.g., 30"
                          value={selectedNode.data.customRetryDelay || ''}
                          onChange={(e) => handleChange('customRetryDelay', parseInt(e.target.value) || 0)}
                          className="bg-white border-orange-200"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Separator />

              {/* SECTION 4: PREVIEW */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-green-600" />
                  <Label className="text-sm font-semibold text-slate-700">Message Preview</Label>
                </div>

                <WhatsAppMessagePreview
                  headerText={selectedNode.data.headerText}
                  bodyText={selectedNode.data.bodyText || 'Please complete this form to continue.'}
                  footerText={selectedNode.data.footerText}
                  buttonLabel={selectedNode.data.buttonLabel || 'Open Form'}
                />
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex gap-3 pt-6 mt-6 border-t">
              <Button
                variant="outline"
                className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-50"
                onClick={() => setSelectedNode(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                onClick={() => {
                  // Validate before closing
                  const errors = [];
                  if (!selectedNode.data.bodyText?.trim()) errors.push('Body text is required');
                  if (!selectedNode.data.buttonLabel?.trim()) errors.push('Button label is required');
                  if (!selectedNode.data.flowId) errors.push('Please select a flow');

                  if (errors.length > 0) {
                    alert('Please fix the following errors:\n\n' + errors.join('\n'));
                  } else {
                    setSelectedNode(null);
                  }
                }}
              >
                Save Configuration
              </Button>
            </div>
          </div>
        )}

        {/* --- Webhook --- */}
        {selectedNode.type === 'webhook' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Webhook</Label>
              <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-6">
              {/* URL & Method */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-slate-700">URL & Method</Label>
                <div className="flex gap-2">
                  <Select onValueChange={(v) => handleChange('method', v)} value={selectedNode.data.method || 'GET'}>
                    <SelectTrigger className="w-[90px] bg-slate-50 border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GET">GET</SelectItem>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="PUT">PUT</SelectItem>
                      <SelectItem value="DELETE">DELETE</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="https://"
                    value={selectedNode.data.url || ''}
                    onChange={(e) => handleChange('url', e.target.value)}
                    className="flex-1 bg-slate-50 border-slate-200"
                  />
                  <Button className="bg-green-500 hover:bg-green-600 text-white px-3">Variables</Button>
                </div>
              </div>

              <Separator />

              {/* Customize Headers */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold text-slate-700">Customize Headers</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 italic">Optional</span>
                    <Switch
                      checked={selectedNode.data.customizeHeaders || false}
                      onCheckedChange={(c) => handleChange('customizeHeaders', c)}
                    />
                  </div>
                </div>
                {selectedNode.data.customizeHeaders && (
                  <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                    <p className="text-xs text-slate-500">Add headers to your request (example: Content-Type: application/json)</p>
                    <p className="text-xs text-orange-500">(User-Agent is not sent as a header by default. make sure you include it if necessary.)</p>
                    <Textarea
                      placeholder='{"Content-Type": "application/json"}'
                      value={selectedNode.data.headers || ''}
                      onChange={(e) => handleChange('headers', e.target.value)}
                      className="font-mono text-xs min-h-[80px]"
                    />
                  </div>
                )}
              </div>

              <Separator />

              {/* Test Your Request */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold text-slate-700">Test Your Request</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 italic">Optional</span>
                    <Switch
                      checked={selectedNode.data.testRequest || false}
                      onCheckedChange={(c) => handleChange('testRequest', c)}
                    />
                  </div>
                </div>
                {selectedNode.data.testRequest && (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-1">
                    <p className="text-xs text-slate-500">Manually set values for test variables</p>
                    <p className="text-xs text-orange-500">(If your request contains variables, you can manually set their values for testing purposes.)</p>

                    <Button
                      className="w-full bg-green-500 hover:bg-green-600 text-white"
                      disabled={selectedNode.data.isTesting}
                      onClick={() => {
                        handleChange('isTesting', true);
                        handleChange('testResult', null);

                        fetch('/api/webhook/test', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            url: selectedNode.data.url,
                            method: selectedNode.data.method,
                            headers: selectedNode.data.headers,
                            body: selectedNode.data.testBody // You might want to add a field for test body if it's not the same as the main body
                          })
                        })
                          .then(res => res.json())
                          .then(data => {
                            handleChange('testResult', data);
                          })
                          .catch(err => {
                            handleChange('testResult', { error: err.message });
                          })
                          .finally(() => {
                            handleChange('isTesting', false);
                          });
                      }}
                    >
                      {selectedNode.data.isTesting ? 'Testing...' : 'Test the request'}
                    </Button>

                    {selectedNode.data.testResult && (
                      <div className="mt-2 p-2 bg-slate-100 rounded text-xs overflow-auto max-h-[200px] border border-slate-200">
                        <div className="font-bold mb-1">
                          Status: <span className={selectedNode.data.testResult.status >= 200 && selectedNode.data.testResult.status < 300 ? "text-green-600" : "text-red-600"}>
                            {selectedNode.data.testResult.status} {selectedNode.data.testResult.statusText}
                          </span>
                        </div>
                        {selectedNode.data.testResult.error && (
                          <div className="text-red-500 mb-1">Error: {selectedNode.data.testResult.error}</div>
                        )}
                        <pre className="whitespace-pre-wrap text-slate-700">
                          {JSON.stringify(selectedNode.data.testResult.body, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Separator />

              {/* Save Responses as Variables */}
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold text-slate-700">Save Responses as Variables</Label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 italic">Optional</span>
                  <Switch
                    checked={selectedNode.data.saveResponse || false}
                    onCheckedChange={(c) => handleChange('saveResponse', c)}
                  />
                </div>
              </div>

              <Separator />

              {/* Response Routing */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold text-slate-700">Response Routing</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 italic">Optional</span>
                    <Switch
                      checked={selectedNode.data.responseRouting || false}
                      onCheckedChange={(c) => handleChange('responseRouting', c)}
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500">Split your chatbot based on response status codes (200, 400, 500, etc).</p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex gap-3 pt-6 mt-6">
              <Button
                variant="outline"
                className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-50"
                onClick={() => setSelectedNode(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                onClick={() => setSelectedNode(null)}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {/* --- Google Sheet --- */}
        {selectedNode.type === 'googleSpreadsheet' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Google Spreadsheet</Label>
              <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-6">

              {/* --- 1. Connection Status --- */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-slate-700">Google Account</Label>

                {selectedNode.data.isConnect ? (
                  <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
                    {/* Account Card */}
                    <div className="flex items-center gap-3 p-3 bg-white border border-green-200 rounded-lg shadow-sm relative group">
                      <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm border-2 border-white shadow-sm">
                        {selectedNode.data.selectedAccount?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div className="text-sm font-semibold text-slate-900 truncate">{selectedNode.data.selectedAccount}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                          <div className="text-xs text-slate-500 font-medium">Connected</div>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors">
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onClick={() => {
                            // Reconnect logic
                            const width = 500; const height = 600;
                            const left = window.screen.width / 2 - width / 2;
                            const top = window.screen.height / 2 - height / 2;
                            window.open('/api/auth/google', 'GoogleAuth', `width=${width},height=${height},top=${top},left=${left}`);
                          }}>
                            Reconnect
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50" onClick={() => {
                            handleChange('isConnect', false);
                            handleChange('selectedAccount', undefined);
                          }}>
                            Disconnect
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* --- 2. Spreadsheet Selection --- */}
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Configuration</Label>

                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium text-slate-700">Spreadsheet</Label>
                        <div className="flex gap-2">
                          <Select
                            value={selectedNode.data.sheetId}
                            onValueChange={(v) => {
                              handleChange('sheetId', v);
                              handleChange('sheetName', ''); // Reset worksheet on spreadsheet change
                              handleChange('headers', undefined); // Reset headers
                            }}
                          >
                            <SelectTrigger className="bg-white border-slate-200 h-9 flex-1">
                              <SelectValue placeholder="Choose a spreadsheet..." />
                            </SelectTrigger>
                            <SelectContent>
                              {isLoadingSheets ? (
                                <SelectItem value="loading" disabled>Loading spreadsheets...</SelectItem>
                              ) : sheetError ? (
                                <SelectItem value="error" disabled className="text-red-500 font-medium">{sheetError}</SelectItem>
                              ) : spreadsheets.length > 0 ? (
                                spreadsheets.map((s: any) => (
                                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                ))
                              ) : (
                                <SelectItem value="none" disabled>No spreadsheets found</SelectItem>
                              )}
                            </SelectContent>
                          </Select>

                          <Button
                            id="refresh-sheets-btn"
                            variant="outline" size="icon" className="h-9 w-9 shrink-0 text-slate-500"
                            title="Refresh Headers"
                            onClick={() => {
                              if (selectedNode.data.sheetId && selectedNode.data.sheetName) {
                                const btn = document.getElementById('refresh-icon');
                                if (btn) btn.classList.add('animate-spin');

                                fetch(`/api/google/sheets/${selectedNode.data.sheetId}/headers?email=${selectedNode.data.selectedAccount}&sheetName=${selectedNode.data.sheetName}`)
                                  .then(res => res.json())
                                  .then(data => {
                                    if (data.headers) {
                                      handleChange('headers', data.headers);
                                    } else {
                                      handleChange('headers', []); // Explicitly empty
                                    }
                                  })
                                  .finally(() => {
                                    if (btn) btn.classList.remove('animate-spin');
                                  });
                              }
                            }}
                          >
                            <RefreshCcw id="refresh-icon" className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium text-slate-700">Worksheet Name</Label>
                        <Select
                          value={selectedNode.data.sheetName}
                          onValueChange={(v) => {
                            handleChange('sheetName', v);
                            // Auto-fetch headers when worksheet selected
                            if (selectedNode.data.sheetId) {
                              fetch(`/api/google/sheets/${selectedNode.data.sheetId}/headers?email=${selectedNode.data.selectedAccount}&sheetName=${v}`)
                                .then(res => res.json())
                                .then(data => {
                                  if (data.headers) {
                                    handleChange('headers', data.headers);
                                  } else {
                                    handleChange('headers', []); // Explicitly empty
                                  }
                                });
                            }
                          }}
                        >
                          <SelectTrigger className="bg-white border-slate-200 h-9">
                            <SelectValue placeholder="Select worksheet..." />
                          </SelectTrigger>
                          <SelectContent>
                            {isLoadingWorksheets ? (
                              <SelectItem value="loading" disabled>Loading worksheets...</SelectItem>
                            ) : worksheetError ? (
                              <SelectItem value="error" disabled className="text-red-500 font-medium">{worksheetError}</SelectItem>
                            ) : worksheets.length > 0 ? (
                              worksheets.map((w: any) => (
                                <SelectItem key={w.title} value={w.title}>{w.title}</SelectItem>
                              ))
                            ) : (
                              <SelectItem value="none" disabled>{selectedNode.data.sheetId ? 'No worksheets found' : 'Select a spreadsheet first'}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-sm font-medium text-slate-700">Action</Label>
                        <Select
                          value={selectedNode.data.action || 'insert'}
                          onValueChange={(v) => handleChange('action', v)}
                        >
                          <SelectTrigger className="bg-white border-slate-200 h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="insert">Insert New Row</SelectItem>
                            <SelectItem value="update">Update Existing Row</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Duplicate Prevention Toggle */}
                      {selectedNode.data.action === 'insert' && (
                        <div className="flex items-center gap-2 pt-1">
                          <Switch
                            id="prevent-dupes"
                            checked={selectedNode.data.preventDuplicates || false}
                            onCheckedChange={(c) => handleChange('preventDuplicates', c)}
                          />
                          <Label htmlFor="prevent-dupes" className="text-xs text-slate-600 font-medium cursor-pointer">Prevent duplicate rows</Label>
                        </div>
                      )}
                    </div>

                    <Separator />

                    {/* --- 3. Dynamic Column Mapping --- */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold text-slate-700">Column Mapping</Label>
                        <Button
                          variant="ghost" size="sm" className="h-6 text-xs text-blue-600 hover:text-blue-700 px-2"
                          onClick={() => {
                            const btn = document.getElementById('refresh-sheets-btn');
                            if (btn) btn.click();
                          }}
                          disabled={!selectedNode.data.sheetId || !selectedNode.data.sheetName}
                        >
                          Auto-detect Columns
                        </Button>
                      </div>

                      {selectedNode.data.headers && selectedNode.data.headers.length > 0 ? (
                        <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50 max-h-[250px] overflow-y-auto">
                          {selectedNode.data.headers.map((header: string) => (
                            <div key={header} className="grid grid-cols-12 gap-2 items-center">
                              <div className="col-span-4 text-xs font-medium text-slate-600 truncate" title={header}>{header}</div>
                              <div className="col-span-1 text-slate-400 text-center">→</div>
                              <div className="col-span-7 relative">
                                <MappingField
                                  header={header}
                                  value={selectedNode.data.mapping?.[header] || ''}
                                  variables={workflowVariables}
                                  onChange={(v) => {
                                    const newMapping = { ...(selectedNode.data.mapping || {}) };
                                    newMapping[header] = v;
                                    handleChange('mapping', newMapping);
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : selectedNode.data.headers && selectedNode.data.headers.length === 0 ? (
                        <div className="p-4 bg-red-50 border border-red-100 rounded-lg text-center animate-in fade-in zoom-in-95">
                          <p className="text-xs text-red-600 font-medium">No headers found in first row. Please add column names in row 1.</p>
                        </div>
                      ) : (
                        <div className="text-center p-6 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
                          <div className="text-slate-400 text-xs mb-2">{(!selectedNode.data.sheetId || !selectedNode.data.sheetName) ? 'Select spreadsheet and worksheet first' : 'No headers detected'}</div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7"
                            onClick={() => {
                              const btn = document.getElementById('refresh-sheets-btn');
                              if (btn) btn.click();
                            }}
                            disabled={!selectedNode.data.sheetId || !selectedNode.data.sheetName}
                          >
                            Fetch Columns
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* --- Update Options --- */}
                    {selectedNode.data.action === 'update' && (
                      <div className="p-3 bg-blue-50 border border-blue-100 rounded-md space-y-2 animate-in fade-in slide-in-from-top-1">
                        <div className="text-xs font-semibold text-blue-700 mb-1">Update Criteria</div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label className="text-[10px] text-blue-600 uppercase font-bold">Lookup Column</Label>
                            <Select
                              value={selectedNode.data.lookupColumn}
                              onValueChange={(v) => handleChange('lookupColumn', v)}
                            >
                              <SelectTrigger className="h-8 text-xs bg-white border-blue-200">
                                <SelectValue placeholder="Select Col" />
                              </SelectTrigger>
                              <SelectContent>
                                {(selectedNode.data.headers || []).map((h: string) => (
                                  <SelectItem key={h} value={h}>{h}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[10px] text-blue-600 uppercase font-bold">Lookup Value</Label>
                            <Input
                              placeholder="{{email}}"
                              className="h-8 text-xs bg-white border-blue-200"
                              value={selectedNode.data.lookupValue || ''}
                              onChange={(e) => handleChange('lookupValue', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-2">
                      <Button
                        id="google-test-btn"
                        className="w-full bg-slate-800 text-white hover:bg-slate-900 shadow-sm transition-all"
                        onClick={() => {
                          const btn = document.getElementById('google-test-btn');
                          if (!btn) return;
                          const originalText = btn.innerText;
                          btn.innerText = "Testing...";
                          btn.setAttribute('disabled', 'true');

                          fetch('/api/google/sheets/test', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              email: selectedNode.data.selectedAccount,
                              spreadsheetId: selectedNode.data.sheetId,
                              sheetName: selectedNode.data.sheetName,
                              action: selectedNode.data.action,
                              mapping: selectedNode.data.mapping || {},
                              lookupColumn: selectedNode.data.lookupColumn,
                              lookupValue: selectedNode.data.lookupValue,
                              preventDuplicates: selectedNode.data.preventDuplicates,
                              context: {} // No hardcoded values
                            })
                          })
                            .then(res => res.json())
                            .then(data => {
                              if (data.success) {
                                alert(`Success: ${data.message || 'Action completed'}`);
                              } else {
                                alert(`Error: ${data.message || 'Unknown error'}`);
                              }
                            })
                            .catch(err => alert(`Failed: ${err.message}`))
                            .finally(() => {
                              btn.innerText = originalText;
                              btn.removeAttribute('disabled');
                            });
                        }}
                      >
                        Test Action & Save
                      </Button>
                    </div>

                  </div>
                ) : (
                  /* Disconnected State */
                  <div className="p-1">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 text-center">
                      <div className="w-12 h-12 bg-white rounded-full border border-slate-100 shadow-sm flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /></svg>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-1">Connect Google Sheets</h3>
                      <p className="text-xs text-slate-500 mb-4 px-4">Authenticate to access your spreadsheets and automate data entry.</p>

                      <button
                        className="flex items-center justify-center gap-2 w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium py-2.5 rounded shadow-sm transition-all relative overflow-hidden group"
                        onClick={() => {
                          const width = 500; const height = 600;
                          const left = window.screen.width / 2 - width / 2;
                          const top = window.screen.height / 2 - height / 2;
                          const popup = window.open('/api/auth/google', 'GoogleAuth', `width=${width},height=${height},top=${top},left=${left}`);
                          const handleMessage = (event: MessageEvent) => {
                            if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
                              handleChange('isConnect', true);
                              handleChange('selectedAccount', event.data.user.email);
                              window.removeEventListener('message', handleMessage);
                            }
                          };
                          window.addEventListener('message', handleMessage);
                        }}
                      >
                        <span>Sign in with Google</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex gap-3 pt-6 mt-6">
              <Button
                variant="outline"
                className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-50"
                onClick={() => setSelectedNode(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                onClick={() => setSelectedNode(null)}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {/* --- Sets --- */}
        {selectedNode.type === 'sets' && (
          <div className="space-y-3">
            <Label>Set ID</Label>
            <Input
              placeholder="Catalog Set ID"
              value={selectedNode.data.setId || ''}
              onChange={(e) => handleChange('setId', e.target.value)}
            />
            <Label>Header Text</Label>
            <Input
              placeholder="Check out our collection"
              value={selectedNode.data.headerText || ''}
              onChange={(e) => handleChange('headerText', e.target.value)}
            />
          </div>
        )}

        {/* --- Product --- */}
        {selectedNode.type === 'product' && (
          <div className="space-y-3">
            <Label>Catalog ID</Label>
            <Input
              placeholder="Catalog ID"
              value={selectedNode.data.catalogId || ''}
              onChange={(e) => handleChange('catalogId', e.target.value)}
            />
            <Label>Product ID</Label>
            <Input
              placeholder="Product ID"
              value={selectedNode.data.productId || ''}
              onChange={(e) => handleChange('productId', e.target.value)}
            />
          </div>
        )}

        {/* --- LLM Node --- */}
        {selectedNode.type === 'llm' && (
          <div className="space-y-4">
            {/* Info banner */}
            <div className="bg-violet-50 border border-violet-200 rounded-lg p-3 flex gap-2">
              <div className="text-violet-500 mt-0.5">🧠</div>
              <div className="text-xs text-violet-800 leading-relaxed">
                <strong>LLM Node</strong> sends the user's message to Gemini AI with your system prompt and optionally replies to the user or saves the response to a variable for later use in conditions or messages.
              </div>
            </div>

            {/* System Prompt */}
            <div className="space-y-1.5">
              <Label>System Prompt</Label>
              <Textarea
                placeholder="You are a helpful customer support agent for Acme Corp. Answer queries about orders, returns and products."
                value={selectedNode.data.systemPrompt || ''}
                onChange={(e) => handleChange('systemPrompt', e.target.value)}
                className="resize-none text-sm min-h-[120px]"
              />
              <p className="text-[11px] text-slate-400">Tell the AI who it is and what it should do. You can use {'{{variables}}'} here.</p>
            </div>

            {/* User Prompt (Override) */}
            <div className="space-y-1.5">
              <Label>User Prompt (User Query)</Label>
              <Textarea
                placeholder="Translate this to Spanish: {{message}}"
                value={selectedNode.data.userPrompt || ''}
                onChange={(e) => handleChange('userPrompt', e.target.value)}
                className="resize-none text-sm min-h-[80px]"
              />
              <p className="text-[11px] text-slate-400">
                Custom query to send to the AI. Use <code className="bg-slate-100 px-1 rounded">{"{{message}}"}</code> for the user's incoming message, or use other variables.
              </p>
            </div>

            {/* Model */}
            <div className="space-y-1.5">
              <Label>Model</Label>
              <Select
                value={selectedNode.data.model || 'gemini-2.5-flash'}
                onValueChange={(v) => handleChange('model', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash (Default)</SelectItem>
                  <SelectItem value="gemini-2.5-pro">Gemini 2.5 Pro</SelectItem>
                  <SelectItem value="gemini-2.0-flash">Gemini 2.0 Flash</SelectItem>
                  <SelectItem value="gemini-3-flash-preview">Gemini 3 Flash Preview</SelectItem>
                  <SelectItem value="gemini-flash-latest">Gemini Flash Latest</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Max Tokens */}
            <div className="space-y-1.5">
              <Label>Max Response Length (tokens)</Label>
              <Input
                type="number"
                placeholder="512"
                min={64}
                max={4096}
                value={selectedNode.data.maxTokens || ''}
                onChange={(e) => handleChange('maxTokens', parseInt(e.target.value) || 512)}
              />
              <p className="text-[11px] text-slate-400">~1 token ≈ 4 characters. 512 = ~2 paragraphs.</p>
            </div>

            {/* Send Reply to User */}
            <div className="flex items-center justify-between py-2 border-t border-slate-100">
              <div>
                <Label className="text-sm">Send reply to user</Label>
                <p className="text-[11px] text-slate-400">Send the AI response as a WhatsApp message</p>
              </div>
              <Switch
                checked={selectedNode.data.sendReply !== false}
                onCheckedChange={(v) => handleChange('sendReply', v)}
              />
            </div>

            {/* Save to Variable */}
            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <Label>Save response to variable</Label>
              <Input
                placeholder="ai_response"
                value={selectedNode.data.saveToVariable || ''}
                onChange={(e) => handleChange('saveToVariable', e.target.value)}
              />
              <p className="text-[11px] text-slate-400">
                Store the AI reply in a variable, e.g. <code className="bg-slate-100 px-1 rounded">ai_response</code>. Use it later as <code className="bg-slate-100 px-1 rounded">{"{{ai_response}}"}</code>
              </p>
            </div>

            {/* Temperature */}
            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <Label>Temperature (creativity)</Label>
              <Select
                value={String(selectedNode.data.temperature ?? 0.7)}
                onValueChange={(v) => handleChange('temperature', parseFloat(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">0 — Deterministic (exact)</SelectItem>
                  <SelectItem value="0.3">0.3 — Focused</SelectItem>
                  <SelectItem value="0.7">0.7 — Balanced (default)</SelectItem>
                  <SelectItem value="1">1.0 — Creative</SelectItem>
                  <SelectItem value="1.5">1.5 — Very creative</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <div className="p-4 border-t border-border bg-slate-50">
          <Button
            variant="destructive"
            className="w-full"
            onClick={handleDeleteNode}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Node
          </Button>
        </div>
      </div>
    </div>
  );
}
