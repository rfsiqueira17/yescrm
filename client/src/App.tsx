import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import AccessManagement from "./pages/AccessManagement";
import AccessAuditLog from "./pages/AccessAuditLog";
import { PerformanceDashboard } from "./pages/PerformanceDashboard";
import Menu from "./pages/Menu";
import GoalsDashboard from "./pages/GoalsDashboard";
import RankingDashboard from "./pages/RankingDashboard";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Auth} />
      <Route path={"/auth"} component={Auth} />
      <Route path={"/menu"} component={Menu} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/access-management"} component={AccessManagement} />
      <Route path={"/access-audit"} component={AccessAuditLog} />
      <Route path={"/performance"} component={PerformanceDashboard} />
      <Route path={"/goals"} component={GoalsDashboard} />
      <Route path={"/ranking"} component={RankingDashboard} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
