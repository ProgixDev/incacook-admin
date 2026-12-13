/** The two km values an admin sets: how far buyers see dishes. Mirrors the server's validation. */
export interface BuyerRadiusInput {
  standard: string;
  traiteur: string;
}

export interface BuyerRadiusValues {
  standardKm: number;
  traiteurKm: number;
}

export const BUYER_RADIUS_MIN_KM = 1;
export const BUYER_RADIUS_STANDARD_MAX_KM = 100;
export const BUYER_RADIUS_TRAITEUR_MAX_KM = 200;

function wholeKm(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) return null;
  return Number(text);
}

export function parseBuyerRadius(input: BuyerRadiusInput): {
  values: BuyerRadiusValues | null;
  error: string | null;
} {
  const standardKm = wholeKm(input.standard);
  const traiteurKm = wholeKm(input.traiteur);
  if (standardKm === null || traiteurKm === null) {
    return { values: null, error: "Saisis des kilomètres entiers (ex. 20)." };
  }
  if (standardKm < BUYER_RADIUS_MIN_KM || standardKm > BUYER_RADIUS_STANDARD_MAX_KM) {
    return {
      values: null,
      error: `Le rayon standard doit être entre ${BUYER_RADIUS_MIN_KM} et ${BUYER_RADIUS_STANDARD_MAX_KM} km.`,
    };
  }
  if (traiteurKm < BUYER_RADIUS_MIN_KM || traiteurKm > BUYER_RADIUS_TRAITEUR_MAX_KM) {
    return {
      values: null,
      error: `Le rayon traiteur doit être entre ${BUYER_RADIUS_MIN_KM} et ${BUYER_RADIUS_TRAITEUR_MAX_KM} km.`,
    };
  }
  if (traiteurKm < standardKm) {
    return { values: null, error: "Le rayon traiteur ne peut pas être inférieur au rayon standard." };
  }
  return { values: { standardKm, traiteurKm }, error: null };
}
