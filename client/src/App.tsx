/** Balanço Editorial — casca mínima para que a interface financeira permaneça clara e focada nos dados. */
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { trpc } from "./lib/trpc";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const authQuery = trpc.auth.me.useQuery(undefined, { retry: false });

  if (authQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7F5] text-sm font-semibold text-[#0E504C]">
        Carregando seu acesso...
      </div>
    );
  }

  if (!authQuery.data) {
    return <Redirect to="/login" />;
  }

  return <Component />;
}

function RootRedirect() {
  const authQuery = trpc.auth.me.useQuery(undefined, { retry: false });

  if (authQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7F5] text-sm font-semibold text-[#0E504C]">
        Carregando seu acesso...
      </div>
    );
  }

  if (authQuery.data) {
    return <Redirect to="/dashboard" />;
  }

  return <Redirect to="/login" />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login">
        {() => <Login initialMode="login" />}
      </Route>
      <Route path="/register">
        {() => <Login initialMode="register" />}
      </Route>
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/forgot-password" component={ResetPassword} />
      <Route path="/dashboard">
        {() => <ProtectedRoute component={Home} />}
      </Route>
      <Route path="/" component={RootRedirect} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

