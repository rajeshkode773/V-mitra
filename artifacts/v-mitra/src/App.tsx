import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import AuthPage from "@/pages/AuthPage";
import Home from "@/pages/Home";
import MapPage from "@/pages/MapPage";
import Guide from "@/pages/Guide";
import Notifications from "@/pages/Notifications";
import Candidates from "@/pages/Candidates";
import Profile from "@/pages/Profile";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={AuthPage} />
      <Route path="/home">
        <ProtectedRoute><Home /></ProtectedRoute>
      </Route>
      <Route path="/map">
        <ProtectedRoute><MapPage /></ProtectedRoute>
      </Route>
      <Route path="/guide">
        <ProtectedRoute><Guide /></ProtectedRoute>
      </Route>
      <Route path="/notifications">
        <ProtectedRoute><Notifications /></ProtectedRoute>
      </Route>
      <Route path="/candidates">
        <ProtectedRoute><Candidates /></ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute><Profile /></ProtectedRoute>
      </Route>
      {/* Applications route stub for now */}
      <Route path="/applications">
        <ProtectedRoute>
          <div className="p-4 text-center mt-20">Coming soon</div>
        </ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Layout>
            <Router />
          </Layout>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
