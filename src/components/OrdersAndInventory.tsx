"use client";

import React, { useState } from "react";
import { AlertTriangle, PlusCircle, Send } from "lucide-react";
import type {
  ReliefOrder,
  ReliefZone,
  SeverityLevel,
  SupplyHub,
  SupplyType,
} from "@/types/ares";

interface OrdersAndInventoryProps {
  isDark: boolean;
  orders: ReliefOrder[];
  hubs: SupplyHub[];
  zones: ReliefZone[];
  isSubmitting: boolean;
  formError: string | null;
  onCreateOrder: (payload: {
    zoneId: string;
    supplyType: SupplyType;
    quantity: number;
    urgency: SeverityLevel;
    notes?: string;
  }) => void;
}

const SUPPLY_TYPES: SupplyType[] = [
  "Water",
  "Medical Kits",
  "Food Rations",
  "Power Units",
];

export const OrdersAndInventory = React.memo(function OrdersAndInventory({
  isDark,
  orders,
  hubs,
  zones,
  isSubmitting,
  formError,
  onCreateOrder,
}: OrdersAndInventoryProps) {
  const [zoneId, setZoneId] = useState<string>(zones[0]?.id ?? "zone-coastal");
  const [supplyType, setSupplyType] = useState<SupplyType>("Water");
  const [quantity, setQuantity] = useState<number>(100);
  const [urgency, setUrgency] = useState<SeverityLevel>("Critical");
  const [notes, setNotes] = useState<string>("");

  const inputStyle = isDark
    ? "bg-white/[0.05] border-white/15 text-[#F5F5F7] focus:border-[#0A84FF]"
    : "bg-black/[0.03] border-black/10 text-[#1D1D1F] focus:border-[#0071E3]";

  const subCard = isDark
    ? "border-white/10 bg-white/[0.04]"
    : "border-black/[0.08] bg-black/[0.025]";

  const muted = isDark ? "text-[#98989D]" : "text-[#6E6E73]";

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    onCreateOrder({
      zoneId,
      supplyType,
      quantity,
      urgency,
      notes: notes.trim() ? notes.trim() : undefined,
    });
    setNotes("");
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* New Emergency SOS Form */}
      <section
        aria-label="Create New Emergency SOS"
        className="apple-glass rounded-2xl border p-4 xl:col-span-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <PlusCircle
            className="h-4 w-4"
            style={{ color: isDark ? "#FF453A" : "#D70015" }}
            aria-hidden="true"
          />
          <h2 className="text-sm font-semibold tracking-tight">New Emergency SOS</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="sos-zone" className="mb-1 block text-xs font-semibold">
              Target Relief Zone
            </label>
            <select
              id="sos-zone"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${inputStyle}`}
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id} className={isDark ? "bg-[#1C1C1E]" : "bg-white"}>
                  {z.name} ({z.severity})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="sos-supply" className="mb-1 block text-xs font-semibold">
                Supply Type
              </label>
              <select
                id="sos-supply"
                value={supplyType}
                onChange={(e) => setSupplyType(e.target.value as SupplyType)}
                className={`w-full rounded-xl border px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${inputStyle}`}
              >
                {SUPPLY_TYPES.map((s) => (
                  <option key={s} value={s} className={isDark ? "bg-[#1C1C1E]" : "bg-white"}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sos-qty" className="mb-1 block text-xs font-semibold">
                Quantity (10-500)
              </label>
              <input
                id="sos-qty"
                type="number"
                min={10}
                max={500}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                required
                className={`font-mono-tech w-full rounded-xl border px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${inputStyle}`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="sos-urgency" className="mb-1 block text-xs font-semibold">
              Urgency Level
            </label>
            <select
              id="sos-urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as SeverityLevel)}
              className={`w-full rounded-xl border px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${inputStyle}`}
            >
              <option value="Critical" className={isDark ? "bg-[#1C1C1E]" : "bg-white"}>Critical</option>
              <option value="High" className={isDark ? "bg-[#1C1C1E]" : "bg-white"}>High</option>
              <option value="Moderate" className={isDark ? "bg-[#1C1C1E]" : "bg-white"}>Moderate</option>
            </select>
          </div>

          <div>
            <label htmlFor="sos-notes" className="mb-1 block text-xs font-semibold">
              Tactical Notes (optional)
            </label>
            <input
              id="sos-notes"
              type="text"
              maxLength={240}
              placeholder="e.g., Bridge washout reported near sector"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${inputStyle}`}
            />
          </div>

          {formError && (
            <p
              role="alert"
              className="text-xs font-semibold"
              style={{ color: isDark ? "#FF453A" : "#D70015" }}
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white transition-transform duration-150 active:scale-[0.97] hover:-translate-y-[0.5px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF453A]"
            style={{ backgroundColor: isDark ? "#FF453A" : "#D70015" }}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSubmitting ? "Coordinating Swarm..." : "Dispatch Swarm SOS"}</span>
          </button>
        </form>
      </section>

      {/* Active Relief Orders Queue */}
      <section
        aria-label="Relief Orders Queue"
        className="apple-glass rounded-2xl border p-4 xl:col-span-4"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight">Relief Orders Queue</h2>
          <span className={`font-mono-tech text-xs ${muted}`}>{orders.length} total</span>
        </div>

        <div className="max-h-[295px] space-y-2 overflow-y-auto pr-1">
          {orders.map((order) => {
            const statusStyle: React.CSSProperties =
              order.status === "DELIVERED"
                ? {
                    backgroundColor: isDark ? "rgba(48, 209, 88, 0.16)" : "rgba(30, 142, 62, 0.10)",
                    color: isDark ? "#30D158" : "#1E8E3E",
                  }
                : order.status === "BLOCKED"
                  ? {
                      backgroundColor: isDark ? "rgba(255, 69, 58, 0.16)" : "rgba(215, 0, 21, 0.10)",
                      color: isDark ? "#FF453A" : "#D70015",
                    }
                  : order.status === "PENDING_APPROVAL" || order.status === "REROUTED"
                    ? {
                        backgroundColor: isDark ? "rgba(255, 159, 10, 0.16)" : "rgba(178, 80, 0, 0.10)",
                        color: isDark ? "#FF9F0A" : "#B25000",
                      }
                    : {
                        backgroundColor: isDark ? "rgba(10, 132, 255, 0.16)" : "rgba(0, 113, 227, 0.10)",
                        color: isDark ? "#64D2FF" : "#0071E3",
                      };

            return (
              <div
                key={order.id}
                className={`animate-apple-fade-up apple-card-hover rounded-xl border p-2.5 ${subCard}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs font-semibold">{order.id}</span>
                  <span
                    className="apple-pill-tactile rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={statusStyle}
                  >
                    {order.status.replace("_", " ")}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold">
                  {order.quantity} {order.supplyType} → {order.zoneName}
                </div>
                <div className={`mt-1 flex flex-wrap items-center gap-2 text-[11px] ${muted}`}>
                  <span>Hub: {order.hubName ?? "Unassigned"}</span>
                  <span>•</span>
                  <span>
                    Unit: {order.assignedVehicleCallsign ?? "Pending"}
                    {order.isDroneAirlift ? " (Airlift)" : ""}
                  </span>
                  <span>•</span>
                  <span className="font-mono-tech">ETA {order.etaMinutes}m</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Regional Hub Inventory Matrix */}
      <section
        aria-label="Regional Hub Inventory Matrix"
        className="apple-glass rounded-2xl border p-4 xl:col-span-4"
      >
        <h2 className="mb-3 text-sm font-semibold tracking-tight">
          Regional Hub Inventory Matrix
        </h2>

        <div className="max-h-[295px] space-y-2.5 overflow-y-auto pr-1">
          {hubs.map((hub) => (
            <div
              key={hub.id}
              className={`apple-card-hover rounded-xl border p-2.5 ${subCard}`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold">{hub.name}</span>
                <span
                  className="font-mono-tech text-[10px] font-semibold"
                  style={{ color: isDark ? "#0A84FF" : "#0071E3" }}
                >
                  {hub.shortCode}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {SUPPLY_TYPES.map((item) => {
                  const qty = hub.inventory[item];
                  const max = hub.maxCapacity[item];
                  const pct = Math.min(100, Math.round((qty / max) * 100));
                  const isLow = pct < 25;

                  return (
                    <div key={item}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1">
                          {item}
                          {isLow && (
                            <AlertTriangle
                              className="h-3 w-3"
                              style={{ color: isDark ? "#FF9F0A" : "#B25000" }}
                              aria-label="Low stock warning"
                            />
                          )}
                        </span>
                        <span className="font-mono-tech font-semibold">{qty}</span>
                      </div>
                      <div
                        className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${
                          isDark ? "bg-white/10" : "bg-black/10"
                        }`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isLow
                              ? isDark
                                ? "#FF9F0A"
                                : "#B25000"
                              : isDark
                                ? "#30D158"
                                : "#1E8E3E",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
});
