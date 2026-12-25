"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";

interface ConsentWithdrawalProps {
  consentId: string;
  channel: "EMAIL" | "WHATSAPP";
  purpose: "TRANSACTIONAL" | "MARKETING";
  onWithdrawn?: () => void;
}

export function ConsentWithdrawal({
  consentId,
  channel,
  purpose,
  onWithdrawn,
}: ConsentWithdrawalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleWithdraw = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/consent/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentId }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to withdraw consent");
      }
      setSuccess(true);
      if (onWithdrawn) onWithdrawn();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to withdraw consent");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-sm text-green-700">
        Consent withdrawn successfully.
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Button
        variant="destructive"
        disabled={loading}
        onClick={handleWithdraw}
      >
        {loading ? "Withdrawing..." : `Withdraw ${purpose} consent for ${channel}`}
      </Button>
      {error && <span className="text-sm text-red-700">{error}</span>}
    </div>
  );
}