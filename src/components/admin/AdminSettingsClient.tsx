"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BusinessSettingsRecord } from "@/types/database";

interface AdminSettingsClientProps {
  initialSettings: BusinessSettingsRecord;
}

export function AdminSettingsClient({ initialSettings }: AdminSettingsClientProps) {
  const [form, setForm] = React.useState(initialSettings);
  const [saving, setSaving] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_name: form.business_name,
          address: form.address,
          phone: form.phone,
          whatsapp_number: form.whatsapp_number,
          email: form.email,
          instagram_url: form.instagram_url,
          google_maps_url: form.google_maps_url,
          upi_id: form.upi_id,
          upi_payee_name: form.upi_payee_name,
          allow_guest_booking: form.allow_guest_booking,
          cancellation_policy: form.cancellation_policy,
          privacy_policy: form.privacy_policy,
          terms_and_conditions: form.terms_and_conditions,
        }),
      });
      if (!res.ok) {
        toast.error("Failed to save business settings");
        return;
      }
      toast.success("Business settings saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-semibold text-foreground">Business Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure official contact details, UPI ID, guest booking access, and legal policies.
        </p>
      </div>

      <section className="rounded-lg border border-border bg-card p-6 grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Business Name</Label>
          <Input
            value={form.business_name}
            onChange={(e) => setForm({ ...form, business_name: e.target.value })}
            required
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Venue Address</Label>
          <Input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Phone Number</Label>
          <Input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+91 98XXXXXXXX"
          />
        </div>
        <div className="space-y-1.5">
          <Label>WhatsApp Number</Label>
          <Input
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
            placeholder="+91 98XXXXXXXX"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Contact Email</Label>
          <Input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Instagram URL</Label>
          <Input
            value={form.instagram_url}
            onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>Google Maps Location URL</Label>
          <Input
            value={form.google_maps_url}
            onChange={(e) => setForm({ ...form, google_maps_url: e.target.value })}
            placeholder="https://maps.google.com/..."
          />
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-6 grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Business UPI ID (for Manual UPI Checkout)</Label>
          <Input
            value={form.upi_id}
            onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
            placeholder="merchant@upi"
          />
        </div>
        <div className="space-y-1.5">
          <Label>UPI Payee Name</Label>
          <Input
            value={form.upi_payee_name}
            onChange={(e) => setForm({ ...form, upi_payee_name: e.target.value })}
          />
        </div>
        <label className="sm:col-span-2 flex items-center gap-2.5 text-sm font-medium pt-2">
          <input
            type="checkbox"
            checked={form.allow_guest_booking}
            onChange={(e) => setForm({ ...form, allow_guest_booking: e.target.checked })}
            className="accent-primary"
          />
          <span>Allow guest bookings without requiring customer login</span>
        </label>
      </section>

      <section className="rounded-lg border border-border bg-card p-6 space-y-4">
        <div className="space-y-1.5">
          <Label>Cancellation Policy</Label>
          <Textarea
            value={form.cancellation_policy}
            onChange={(e) => setForm({ ...form, cancellation_policy: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Privacy Policy</Label>
          <Textarea
            value={form.privacy_policy}
            onChange={(e) => setForm({ ...form, privacy_policy: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Terms & Conditions</Label>
          <Textarea
            value={form.terms_and_conditions}
            onChange={(e) => setForm({ ...form, terms_and_conditions: e.target.value })}
          />
        </div>
      </section>

      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save All Business Settings"}
      </Button>
    </form>
  );
}
