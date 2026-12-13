import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBuyerRadius } from "./buyer-radius.ts";

test("accepts whole km with traiteur at or above standard", () => {
  assert.deepEqual(parseBuyerRadius({ standard: "20", traiteur: "50" }), {
    values: { standardKm: 20, traiteurKm: 50 },
    error: null,
  });
  assert.equal(parseBuyerRadius({ standard: "30", traiteur: "30" }).error, null);
});

test("refuses decimals, empty and text", () => {
  for (const input of [
    { standard: "2.5", traiteur: "50" },
    { standard: "", traiteur: "50" },
    { standard: "vingt", traiteur: "50" },
  ]) {
    assert.equal(parseBuyerRadius(input).values, null);
  }
});

test("refuses out of range values and a traiteur radius below the standard one", () => {
  assert.equal(parseBuyerRadius({ standard: "0", traiteur: "50" }).values, null);
  assert.equal(parseBuyerRadius({ standard: "101", traiteur: "150" }).values, null);
  assert.equal(parseBuyerRadius({ standard: "20", traiteur: "201" }).values, null);
  assert.match(parseBuyerRadius({ standard: "30", traiteur: "20" }).error ?? "", /inférieur/);
});
