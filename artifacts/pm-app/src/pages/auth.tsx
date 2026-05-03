import { useState } from "react";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from "@/contexts/user-context";

export default function Auth() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { currentUser, setCurrentUser } = useCurrentUser();
  const { toast } = useToast();

  const submit = () => {
    toast({ title: mode === "login" ? "Logged in" : "Account created", description: "You can now shop and pay." });
    if (currentUser) setCurrentUser({ ...currentUser, name: name || currentUser.name, email: email || currentUser.email });
  };

  return (
    <Layout>
      <div className="max-w-md mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>{mode === "login" ? "Login" : "Sign Up"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {mode === "signup" && (
              <div>
                <Label>Name</Label>
                <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            )}
            <div>
              <Label>Email</Label>
              <Input className="mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label>Password</Label>
              <Input className="mt-1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button className="w-full" onClick={submit}>{mode === "login" ? "Login" : "Create Account"}</Button>
            <Separator />
            <div className="grid gap-2">
              <Button variant="outline" onClick={() => toast({ title: "Google sign-in", description: "Social sign-in is ready for integration." })}>Continue with Google</Button>
              <Button variant="outline" onClick={() => toast({ title: "Apple sign-in", description: "Social sign-in is ready for integration." })}>Continue with Apple</Button>
              <Button variant="outline" onClick={() => toast({ title: "Email sign-in", description: "Use your email and password to sign in." })}>Continue with Email</Button>
            </div>
            <button className="text-sm text-primary w-full" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
              {mode === "login" ? "Need an account? Sign up" : "Already have an account? Login"}
            </button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}