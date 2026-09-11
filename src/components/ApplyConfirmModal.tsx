"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

export type ApplyConfirmTarget = {
  requestId: string;
  title: string;
  ngoId: string;
  ngoName?: string;
  score?: number;
};

export function ApplyConfirmModal({
  target,
  applying,
  onConfirm,
  onClose,
}: {
  target: ApplyConfirmTarget | null;
  applying?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!target) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !applying) onClose();
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [target, applying, onClose]);

  if (!target) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4"
      onClick={() => {
        if (!applying) onClose();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-confirm-title"
        className="animate-scale-in w-full max-w-[420px] overflow-hidden rounded-t-[28px] border border-border bg-surface sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-2 sm:px-6 sm:pt-6">
          <h2
            id="apply-confirm-title"
            className="text-xl font-normal tracking-tight text-ink"
          >
            Apply to this opportunity?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            You&apos;ll share your interest for{" "}
            <span className="font-medium text-ink">{target.title}</span>
            {target.ngoName ? (
              <>
                {" "}
                with{" "}
                <span className="font-medium text-ink">{target.ngoName}</span>
              </>
            ) : null}
            . The organization can review your profile and respond.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 px-4 text-sm"
            disabled={applying}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-9 px-4 text-sm"
            disabled={applying}
            onClick={onConfirm}
          >
            {applying ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Applying…
              </>
            ) : (
              "Confirm apply"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
