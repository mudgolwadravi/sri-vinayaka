"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PreviewAdminGateProps {
  mode: "supabase" | "preview";
  passcodeConfigured: boolean;
}

export function PreviewAdminGate({ mode, passcodeConfigured }: PreviewAdminGateProps) {
  const router = useRouter();
  const [passcode, setPasscode] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const action = passcodeConfigured ? "login" : "claim";
      const res = await fetch("/api/auth/preview-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, passcode }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Authentication failed");
        return;
      }
      toast.success(action === "claim" ? "Admin passcode set & signed in" : "Admin session unlocked");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  if (mode === "supabase") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="max-w-md w-full rounded-lg border border-border bg-card p-8 space-y-5 text-center">
          <Lock className="h-8 w-8 text-primary mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-foreground">
            Administrator Access Required
          </h1>
          <p className="text-sm text-muted-foreground">
            Please sign in with an administrator account to access the venue management dashboard.
          </p>
          <div className="flex justify-center gap-3">
            <Button asChild variant="outline">
              <Link href="/">Back to Website</Link>
            </Button>
            <Button asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="max-w-md w-full rounded-lg border border-border bg-card p-8 space-y-6">
        <div className="space-y-1.5">
          <Link href="/" className="text-xs font-medium text-primary hover:underline">
            ← Back to Website
          </Link>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            {passcodeConfigured ? "Admin Console Sign In" : "Claim Preview Admin Access"}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {passcodeConfigured
              ? "Enter your administrator passcode to unlock the dashboard."
              : "Supabase Auth is not connected yet. Set an initial administrator passcode (min 6 characters) to protect the preview dashboard."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="admin-passcode">
              {passcodeConfigured ? "Administrator Passcode" : "Create Admin Passcode"}
            </Label>
            <Input
              id="admin-passcode"
              type="password"
              minLength={6}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Minimum 6 characters"
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading
              ? "Verifying..."
              : passcodeConfigured
              ? "Unlock Admin Dashboard"
              : "Claim & Open Dashboard"}
          </Button>
        </form>
      </div>
    </div>
  );
}
