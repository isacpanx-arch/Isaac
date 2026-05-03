import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { UserProvider } from "@/contexts/user-context";

import Dashboard from "@/pages/dashboard";
import Projects from "@/pages/projects";
import ProjectDetail from "@/pages/project-detail";
import Tasks from "@/pages/tasks";
import Team from "@/pages/team";
import Settings from "@/pages/settings";
import Shop from "@/pages/shop";
import ShopCheckout from "@/pages/shop-checkout";
import ShopWithdraw from "@/pages/shop-withdraw";
import Admin from "@/pages/admin";
import Auth from "@/pages/auth";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/shop" />
      </Route>
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/projects" component={Projects} />
      <Route path="/projects/:id" component={ProjectDetail} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/team" component={Team} />
      <Route path="/settings" component={Settings} />
      <Route path="/shop" component={Shop} />
      <Route path="/auth" component={Auth} />
      <Route path="/shop/checkout/:productId" component={ShopCheckout} />
      <Route path="/shop/withdraw" component={ShopWithdraw} />
      <Route path="/admin" component={Admin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <UserProvider>
            <Router />
          </UserProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
