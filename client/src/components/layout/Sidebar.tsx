import { Link, useLocation } from "wouter";
import {
  MessageSquare,
  Users,
  Inbox,
  Settings,
  BarChart,
  Zap,
  Phone,
  LayoutGrid,
  CreditCard,
  Share2,
  Workflow,
  FormInput
} from "lucide-react";
import { SiWhatsapp } from "react-icons/si";
import { useState } from "react";

const NAV_ITEMS = [
  { icon: LayoutGrid, label: "Dashboard", href: "/dashboard" },
  { icon: Users, label: "Audience", href: "/audience" },
  { icon: Inbox, label: "Team Inbox", href: "/inbox" },
  { icon: MessageSquare, label: "Broadcasts", href: "/broadcasts" },
  { icon: Phone, label: "Phone", href: "/phone" },
  { icon: CreditCard, label: "Commerce", href: "/commerce" },
  { icon: BarChart, label: "Analytics", href: "/analytics" },
  { icon: Share2, label: "Connectors", href: "/connectors" },
  { icon: Settings, label: "Settings", href: "/settings" },
];

export function Sidebar() {
  const [location] = useLocation();
  const [automationsExpanded, setAutomationsExpanded] = useState(true);

  const isAutomationsActive = location.startsWith('/app') || location.startsWith('/flows') || location.startsWith('/whatsapp-flows');

  return (
    <div className="w-[240px] h-screen bg-white border-r border-border flex flex-col flex-shrink-0 z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
      <div className="h-16 flex items-center px-6 border-b border-border">
        <div className="flex items-center gap-2 text-primary font-bold text-xl">
          <SiWhatsapp className="w-6 h-6 text-[#25D366]" />
          <span className="text-slate-800 tracking-tight">FlowBot</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href;

          return (
            <Link key={item.label} href={item.href}>
              <div
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
                  ${isActive
                    ? "bg-primary/10 text-primary shadow-sm"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
                `}
              >
                <item.icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-slate-400"}`} />
                {item.label}
              </div>
            </Link>
          );
        })}

        {/* Automations Section with Submenu */}
        <div>
          <div
            className={`
              flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
              ${isAutomationsActive
                ? "bg-primary/10 text-primary shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
            `}
            onClick={() => setAutomationsExpanded(!automationsExpanded)}
          >
            <Zap className={`w-5 h-5 ${isAutomationsActive ? "text-primary" : "text-slate-400"}`} />
            Automations
            <svg
              className={`w-4 h-4 ml-auto transition-transform ${automationsExpanded ? 'rotate-90' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>

          {automationsExpanded && (
            <div className="ml-6 mt-1 space-y-1">
              <Link href="/flows">
                <div
                  className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
                    ${location.startsWith('/flows') || location.startsWith('/app')
                      ? "bg-primary/5 text-primary"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
                  `}
                >
                  <Workflow className="w-4 h-4" />
                  Chatbot Flows
                </div>
              </Link>

              <Link href="/whatsapp-flows">
                <div
                  className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer
                    ${location.startsWith('/whatsapp-flows')
                      ? "bg-primary/5 text-primary"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
                  `}
                >
                  <FormInput className="w-4 h-4" />
                  WhatsApp Flows
                </div>
              </Link>
            </div>
          )}
        </div>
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
