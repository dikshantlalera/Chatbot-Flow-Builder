import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import BuilderPage from "@/pages/Builder";
import FlowsPage from "@/pages/FlowsPage";
import { WhatsAppFlowsPage } from "@/pages/WhatsAppFlowsPage";
import { WhatsAppFlowBuilder } from "@/components/whatsapp-flows/WhatsAppFlowBuilder";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/flows" />
      </Route>
      <Route path="/flows" component={FlowsPage} />
      <Route path="/app" component={BuilderPage} />

      {/* WhatsApp Flows Routes */}
      <Route path="/whatsapp-flows" component={WhatsAppFlowsPage} />
      <Route path="/whatsapp-flows/:id" component={WhatsAppFlowBuilder} />

      {/* For demo purposes, redirect all sidebar links to builder or 404 */}
      <Route path="/dashboard" component={() => <Redirect to="/flows" />} />
      <Route path="/audience" component={() => <Redirect to="/flows" />} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
