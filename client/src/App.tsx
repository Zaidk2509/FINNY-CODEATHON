import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import AuthPage from "@/pages/auth-page";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { useFinance } from "./context/FinanceContext";
import { FinanceProvider } from "./context/FinanceContext";
import { PetProvider } from "./context/PetContext";
import { AuthProvider } from "./hooks/use-auth";
import { ProtectedRoute } from "./lib/protected-route";

function Router() {
  return (
    <Switch>
      <ProtectedRoute path="/" component={Home} />
      <Route path="/auth" component={AuthPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

// Separate component for error handling that uses the Finance context
function ErrorToastHandler() {
  const { toast } = useToast();
  const { error } = useFinance();

  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);
  
  return null;
}

// Render the app content with context access
function AppContent() {
  return (
    <>
      <Router />
      <ErrorToastHandler />
      <Toaster />
    </>
  );
}

// Main app component with context providers
function App() {
  return (
    <AuthProvider>
      <FinanceProvider>
        <PetProvider>
          <AppContent />
        </PetProvider>
      </FinanceProvider>
    </AuthProvider>
  );
}

export default App;
