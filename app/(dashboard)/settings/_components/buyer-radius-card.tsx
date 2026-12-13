"use client";

import { useState } from "react";
import { MapPin, ShieldAlert } from "lucide-react";
import { patch } from "@/lib/api";
import { useAdminMutation, useAdminQuery } from "@/lib/query";
import { useAuth, isFullAdminRole } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTableError } from "@/components/dashboard/data-table-states";
import { formatDateTimeFr } from "@/lib/utils";
import { SETTINGS_CARD } from "./settings-ui";
import { parseBuyerRadius, type BuyerRadiusValues } from "./buyer-radius";

interface BuyerRadiusSetting extends BuyerRadiusValues {
  isDefault: boolean;
  minKm: number;
  standardMaxKm: number;
  traiteurMaxKm: number;
  updatedAt: string | null;
  updatedById: string | null;
}

const PATH = "/admin/settings/buyer-radius";

export function BuyerRadiusCard() {
  const { user } = useAuth();
  if (!user || !isFullAdminRole(user.role)) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-8 text-center">
        <ShieldAlert className="h-7 w-7 text-error" />
        <h2 className="text-base font-semibold text-on-surface">Accès réservé aux administrateurs</h2>
      </div>
    );
  }
  return <BuyerRadiusEditor />;
}

function BuyerRadiusEditor() {
  const query = useAdminQuery<BuyerRadiusSetting>({ path: PATH });
  const save = useAdminMutation<BuyerRadiusSetting, BuyerRadiusValues>((body, opts) => patch(PATH, body, opts));
  const [standard, setStandard] = useState("");
  const [traiteur, setTraiteur] = useState("");
  const [seeded, setSeeded] = useState("");
  const [saved, setSaved] = useState(false);

  const signature = query.data ? `${query.data.standardKm}/${query.data.traiteurKm}` : "";
  if (query.data && signature !== seeded) {
    setSeeded(signature);
    setStandard(String(query.data.standardKm));
    setTraiteur(String(query.data.traiteurKm));
  }

  const validation = parseBuyerRadius({ standard, traiteur });
  const changed = query.data != null && (standard !== String(query.data.standardKm) || traiteur !== String(query.data.traiteurKm));

  async function persist() {
    if (!validation.values) return;
    setSaved(false);
    try {
      await save.mutate(validation.values);
      setSaved(true);
      query.refetch();
    } catch {
      // The API error is displayed inline below.
    }
  }

  return (
    <Card className={SETTINGS_CARD}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          Rayon de recherche des acheteurs
        </CardTitle>
        <CardDescription>
          Jusqu’où un acheteur voit les plats autour de l’adresse choisie. Le rayon de livraison des vendeurs ne change pas.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {query.isError ? (
          <DataTableError error={query.error} onRetry={query.refetch} />
        ) : query.isLoading && !query.data ? (
          <p role="status" className="text-sm text-on-surface-variant">Chargement…</p>
        ) : query.data ? (
          <div className="flex flex-col gap-5">
            {query.data.isDefault && (
              <p className="rounded-sm border border-outline-variant bg-surface p-3 text-sm text-on-surface" role="status">
                Valeurs par défaut : 20 km (cuisine maison, restaurant) et 50 km (traiteur).
              </p>
            )}
            {query.data.updatedAt && (
              <p className="text-[11px] text-on-surface-variant">
                Dernière modification : {formatDateTimeFr(query.data.updatedAt)}
                {query.data.updatedById ? ` · Administrateur ${query.data.updatedById}` : ""}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                Cuisine maison et restaurant (km)
                <Input
                  inputMode="numeric"
                  aria-label="Rayon standard en kilomètres"
                  value={standard}
                  onChange={(event) => { setSaved(false); setStandard(event.target.value); }}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                Traiteur (km)
                <Input
                  inputMode="numeric"
                  aria-label="Rayon traiteur en kilomètres"
                  value={traiteur}
                  onChange={(event) => { setSaved(false); setTraiteur(event.target.value); }}
                />
              </label>
            </div>
            <p className="text-[11px] text-on-surface-variant">
              Kilomètres entiers : standard de {query.data.minKm} à {query.data.standardMaxKm} km, traiteur de {query.data.minKm} à {query.data.traiteurMaxKm} km, jamais en dessous du standard.
              Les applications affichent ces limites à jour au prochain chargement de l’accueil.
            </p>
            {validation.error && <p role="alert" className="text-sm text-error">{validation.error}</p>}
            {save.error && <p role="alert" className="text-sm text-error">{save.error.message}{save.error.correlationId ? ` (réf. ${save.error.correlationId})` : ""}</p>}
            {saved && <p role="status" className="text-sm text-success">Rayon enregistré.</p>}
            <div>
              <Button type="button" onClick={persist} disabled={!changed || !validation.values || save.isPending}>Enregistrer</Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
