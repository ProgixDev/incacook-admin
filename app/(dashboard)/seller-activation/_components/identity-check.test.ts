import { test } from "node:test";
import assert from "node:assert/strict";
import { identityLine, validateExtension } from "./identity-check.ts";

const now = new Date("2026-12-10T12:00:00.000Z");

test("no line without a deadline", () => {
  assert.equal(identityLine({ identityCheckDueAt: null, kycState: null }, now), null);
  assert.equal(identityLine({ kycState: "complete" }, now), null);
});

test("a running deadline is a warning with the Paris date", () => {
  const line = identityLine({ identityCheckDueAt: "2026-12-14T11:00:00.000Z", kycState: "incomplete" }, now);
  assert.deepEqual(line, { tone: "warning", text: "Identité : à vérifier avant le 14/12/2026" });
});

test("a passed deadline says the dishes are hidden, and documents waiting are flagged", () => {
  const line = identityLine({ identityCheckDueAt: "2026-12-09T11:00:00.000Z", kycState: "pending_review" }, now);
  assert.equal(line?.tone, "error");
  assert.equal(
    line?.text,
    "Identité en retard depuis le 09/12/2026 : plats masqués · documents à examiner",
  );
});

test("an extension needs 1 to 30 days and a reason", () => {
  assert.equal(validateExtension("7", "Documents envoyés par e-mail"), null);
  assert.match(validateExtension("0", "ok ok") ?? "", /entre 1 et 30/);
  assert.match(validateExtension("31", "ok ok") ?? "", /entre 1 et 30/);
  assert.match(validateExtension("2.5", "ok ok") ?? "", /entre 1 et 30/);
  assert.match(validateExtension("7", "  ") ?? "", /raison/);
});
