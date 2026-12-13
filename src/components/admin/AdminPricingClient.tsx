"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select-native";
import type { BusinessSettingsRecord, CouponRecord } from "@/types/database";

interface AdminPricingClientProps {
  settings: BusinessSettingsRecord;
  initialCoupons: CouponRecord[];
}

export function AdminPricingClient({ settings, initialCoupons }: AdminPricingClientProps) {
  const [defaultRate, setDefaultRate] = React.useState(settings.default_hourly_rate);
  const [weekendRate, setWeekendRate] = React.useState(settings.weekend_hourly_rate);
  const [advancePct, setAdvancePct] = React.useState(settings.advance_payment_percentage);
  const [coupons, setCoupons] = React.useState(initialCoupons);

  const [code, setCode] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [discountType, setDiscountType] = React.useState<"percentage" | "fixed">("percentage");
  const [discountVal, setDiscountVal] = React.useState(10);
  const [minAmount, setMinAmount] = React.useState(2000);

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        default_hourly_rate: defaultRate,
        weekend_hourly_rate: weekendRate,
        advance_payment_percentage: advancePct,
      }),
    });
    if (!res.ok) {
      toast.error("Failed to save pricing rates");
      return;
    }
    toast.success("Pricing configuration updated");
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "coupon",
        payload: {
          code: code.trim().toUpperCase(),
          description: desc.trim(),
          discount_type: discountType,
          discount_value: discountVal,
          min_booking_amount: minAmount,
          max_discount_amount: null,
          valid_from: null,
          valid_until: null,
          usage_limit: null,
          is_active: true,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not create coupon");
      return;
    }
    setCoupons((prev) => [json.coupon as CouponRecord, ...prev]);
    setCode("");
    setDesc("");
    toast.success(`Coupon ${json.coupon.code} saved`);
  };

  return (
    <div className="space-y-10">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-semibold text-foreground">
          Pricing, Advance & Coupons
        </h1>
        <p className="text-sm text-muted-foreground">
          Set hourly weekday/weekend pricing, advance percentage, and promotional discounts.
        </p>
      </div>

      <form
        onSubmit={handleSaveRates}
        className="rounded-lg border border-border bg-card p-6 grid gap-5 sm:grid-cols-3"
      >
        <div className="space-y-1.5">
          <Label>Weekday Hourly Rate (₹)</Label>
          <Input
            type="number"
            min={0}
            value={defaultRate}
            onChange={(e) => setDefaultRate(Number(e.target.value))}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Weekend Hourly Rate (₹)</Label>
          <Input
            type="number"
            min={0}
            value={weekendRate}
            onChange={(e) => setWeekendRate(Number(e.target.value))}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Advance Payment (%)</Label>
          <Input
            type="number"
            min={0}
            max={100}
            value={advancePct}
            onChange={(e) => setAdvancePct(Number(e.target.value))}
            required
          />
        </div>
        <div className="sm:col-span-3">
          <Button type="submit">Save Hourly & Advance Rates</Button>
        </div>
      </form>

      <section className="rounded-lg border border-border bg-card p-6 space-y-6">
        <h2 className="font-display text-2xl font-semibold text-foreground">
          Coupons & Discounts
        </h2>

        <form onSubmit={handleAddCoupon} className="grid gap-4 sm:grid-cols-5 items-end">
          <div className="space-y-1.5">
            <Label>Code</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="FESTIVE15"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Type</Label>
            <NativeSelect
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")}
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (₹)</option>
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label>Value</Label>
            <Input
              type="number"
              min={1}
              value={discountVal}
              onChange={(e) => setDiscountVal(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Min Order (₹)</Label>
            <Input
              type="number"
              min={0}
              value={minAmount}
              onChange={(e) => setMinAmount(Number(e.target.value))}
              required
            />
          </div>
          <Button type="submit">
            <Plus className="mr-1.5 h-4 w-4" />
            Add Coupon
          </Button>
          <div className="sm:col-span-5 space-y-1.5">
            <Label>Description</Label>
            <Input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Seasonal celebration offer"
              required
            />
          </div>
        </form>

        <div className="divide-y divide-border border-t border-border">
          {coupons.map((c) => (
            <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-mono font-semibold text-foreground">{c.code}</p>
                <p className="text-xs text-muted-foreground">{c.description}</p>
              </div>
              <div className="text-right font-mono text-xs tabular-nums">
                <div>
                  {c.discount_type === "percentage"
                    ? `${c.discount_value}% off`
                    : `₹${c.discount_value} off`}
                </div>
                <div className="text-muted-foreground">
                  Min ₹{c.min_booking_amount} · Used {c.used_count}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
