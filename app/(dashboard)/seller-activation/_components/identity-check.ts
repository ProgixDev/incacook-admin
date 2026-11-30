import { formatDateParis } from "./dates";

/** Most an admin can add in one extension (the server refuses more). */
export const IDENTITY_EXTENSION_MAX_DAYS = 30;
export const IDENTITY_REASON_MAX = 500;

export type IdentityTone = "warning" | "error";

/**
 * The identity line of a home cook with a deadline: "à vérifier avant le X" while it runs, "en retard
 * depuis le X" once passed (their dishes are hidden). Documents waiting for review are said too: the
 * admin is the one who has to act then. Null when no deadline runs.
 */
export function identityLine(
  row: { identityCheckDueAt?: string | null; identityDocsPending?: boolean },
  now: Date = new Date(),
): { tone: IdentityTone; text: string } | null {
  if (!row.identityCheckDueAt) return null;
  const due = new Date(row.identityCheckDueAt);
  const passed = due.getTime() <= now.getTime();
  const inReview = row.identityDocsPending === true;
  const base = passed
    ? `Identité en retard depuis le ${formatDateParis(due)} : plats masqués`
    : `Identité : à vérifier avant le ${formatDateParis(due)}`;
  return { tone: passed ? "error" : "warning", text: inReview ? `${base} · documents à examiner` : base };
}

/** Form check of an extension, in French; null when it can be sent. */
export function validateExtension(days: string, reason: string): string | null {
  const n = Number(days.trim());
  if (!Number.isInteger(n) || n < 1 || n > IDENTITY_EXTENSION_MAX_DAYS) {
    return `Indique un nombre de jours entre 1 et ${IDENTITY_EXTENSION_MAX_DAYS}.`;
  }
  const r = reason.trim();
  if (r.length < 3) return "Indique la raison de la prolongation.";
  if (r.length > IDENTITY_REASON_MAX) return `La raison ne doit pas dépasser ${IDENTITY_REASON_MAX} caractères.`;
  return null;
}
