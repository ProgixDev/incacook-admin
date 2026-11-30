"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiError, post } from "@/lib/api";
import { ErrorCodes } from "@/lib/api/error-codes";
import { useAdminMutation } from "@/lib/query";
import { formatDateParis } from "./dates";
import { IDENTITY_EXTENSION_MAX_DAYS, IDENTITY_REASON_MAX, validateExtension } from "./identity-check";

export interface IdentityExtendTarget {
  sellerId: string;
  sellerName: string;
  /** The deadline on screen, sent back so a deadline that moved meanwhile is refused (409). */
  dueAt: string;
}

/** Gives a home cook more days to have their ID and selfie approved. */
export function IdentityExtendDialog({
  target,
  onClose,
  onDone,
  onStale,
}: {
  target: IdentityExtendTarget | null;
  onClose: () => void;
  onDone: (sellerName: string, dueAt: string) => void;
  /** The deadline changed or stopped running since the page loaded: refetch. */
  onStale: (message: string) => void;
}) {
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useAdminMutation<{ sellerId: string; identityCheckDueAt: string }, IdentityExtendTarget>(
    (t, opts) =>
      post(
        `/admin/sellers/${encodeURIComponent(t.sellerId)}/identity-check/extend`,
        { expectedDueAt: t.dueAt, days: Number(days.trim()), reason: reason.trim() },
        opts,
      ),
  );

  useEffect(() => {
    if (target) {
      setDays("7");
      setReason("");
      setFormError(null);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.sellerId, target?.dueAt]);

  if (!target) return null;
  const passed = new Date(target.dueAt).getTime() <= Date.now();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    const invalid = validateExtension(days, reason);
    setFormError(invalid);
    if (invalid) return;
    try {
      const res = await mutation.mutate(target);
      onDone(target.sellerName, res.identityCheckDueAt);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === ErrorCodes.IDENTITY_CHECK_STALE || err.code === ErrorCodes.IDENTITY_CHECK_NOT_RUNNING)
      ) {
        onStale(err.message);
      }
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] sm:w-full">
        <DialogTitle className="[overflow-wrap:anywhere]">{`Prolonger le délai d’identité · ${target.sellerName}`}</DialogTitle>
        <DialogDescription className="[overflow-wrap:anywhere]">
          {passed
            ? `Le délai est passé le ${formatDateParis(target.dueAt)} : les plats de ce vendeur sont masqués. Les jours choisis partent d’aujourd’hui et ses plats réapparaissent tout de suite.`
            : `Le délai actuel est le ${formatDateParis(target.dueAt)}. Les jours choisis s’ajoutent à cette date.`}
        </DialogDescription>
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-on-surface-variant">
            Jours à ajouter (1 à {IDENTITY_EXTENSION_MAX_DAYS})
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={IDENTITY_EXTENSION_MAX_DAYS}
              step={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="rounded-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-on-surface-variant">
            Raison (gardée dans le journal)
            <Input
              value={reason}
              maxLength={IDENTITY_REASON_MAX}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-sm"
            />
          </label>
          {(formError || mutation.error) && (
            <p role="alert" className="text-[12px] text-error">
              {formError ?? mutation.error?.message}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Annuler
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Envoi…" : "Prolonger"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
