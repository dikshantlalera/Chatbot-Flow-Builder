import { Link, useLocation } from "wouter";
import {
  Workflow,
  FormInput
} from "lucide-react";
import { SiWhatsapp } from "react-icons/si";

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-[240px] h-screen bg-white border-r border-border flex flex-col flex-shrink-0 z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
      <div className="h-16 flex items-center px-6 border-b border-border">
        <div className="flex items-center gap-2 text-primary font-bold text-xl">
          <SiWhatsapp className="w-6 h-6 text-[#25D366]" />
          <span className="text-slate-800 tracking-tight">FlowBot</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
        <Link href="/flows">
          <div
            className={`
              flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
              ${location.startsWith('/flows') || location.startsWith('/app')
                ? "bg-primary/10 text-primary shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
            `}
          >
            <Workflow className={`w-5 h-5 ${location.startsWith('/flows') || location.startsWith('/app') ? "text-primary" : "text-slate-400"}`} />
            Chatbot Flows
          </div>
        </Link>

        <Link href="/whatsapp-flows">
          <div
            className={`
              flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
              ${location.startsWith('/whatsapp-flows')
                ? "bg-primary/10 text-primary shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
            `}
          >
            <FormInput className={`w-5 h-5 ${location.startsWith('/whatsapp-flows') ? "text-primary" : "text-slate-400"}`} />
            WhatsApp Flows
          </div>
        </Link>
      </div>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
          <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
            JD
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-slate-900 truncate">John Doe</div>
            <div className="text-xs text-slate-500 truncate">Pro Plan</div>
          </div>
        </div>
      </div>
    </div>
  );
}
