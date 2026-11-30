"use client";

import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";

import { post } from "@/lib/api";
import { isFullAdminRole, useAuth } from "@/lib/auth";
import { useAdminMutation, useAdminQuery } from "@/lib/query";
import { formatDateTimeFr } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DataTableError } from "@/components/dashboard/data-table-states";
import { SETTINGS_CARD } from "./settings-ui";

/** `GET /v1/admin/identity-check` (incacook-server docs/identity-check.md). */
interface IdentityCheckStatus {
  required: boolean;
  updatedAt: string | null;
  updatedById: string | null;
  inGrace: number;
  overdue: number;
}

interface EnableResult extends IdentityCheckStatus {
  sellersGivenDeadline: number;
  dueAt: string | null;
}

/**
 * "Vérification d'identité des cuisiniers": the one-way switch that makes home cooks send their ID
 * and selfie like every other seller. Admin only. Turning it on asks for a confirmation that says
 * what happens, because it cannot be undone from here.
 */
export function IdentityCheckCard() {
  const { user } = useAuth();
  const isAdmin = !!user && isFullAdminRole(user.role);
  const { data, isLoading, isError, error, refetch } = useAdminQuery<IdentityCheckStatus>({
    path: "/admin/identity-check",
    enabled: isAdmin,
  });
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<EnableResult | null>(null);
  const enable = useAdminMutation<EnableResult, void>((_, opts) => post("/admin/identity-check/enable", {}, opts));

  if (!isAdmin) return null;

  async function confirm() {
    try {
      const res = await enable.mutate();
      setResult(res);
      setConfirming(false);
      refetch();
    } catch {
      // enable.error is shown in the dialog.
    }
  }

  return (
    <div>
      <Card className={SETTINGS_CARD}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Vérification d’identité des cuisiniers
          </CardTitle>
          <CardDescription>
            Les cuisiniers (fait maison) envoient leur pièce d’identité et un selfie, comme les autres vendeurs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isError ? (
            <DataTableError error={error} onRetry={refetch} />
          ) : isLoading && !data ? (
            <div className="h-9 w-full animate-pulse rounded bg-surface-container-high" />
          ) : data?.required ? (
            <div className="flex flex-col gap-2 text-sm text-on-surface">
              <p className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-success" />
                Activée{data.updatedAt ? ` le ${formatDateTimeFr(data.updatedAt)}` : ""}
              </p>
              <p className="text-[13px] text-on-surface-variant">
                {data.inGrace} cuisinier{data.inGrace > 1 ? "s" : ""} dans le délai de 14 jours ·{" "}
                <span className={data.overdue > 0 ? "font-medium text-error" : undefined}>
                  {data.overdue} en retard (plats masqués)
                </span>
              </p>
              <p className="text-[12px] text-on-surface-variant">
                Le détail et « Prolonger le délai d’identité » sont dans Activation vendeurs. Valide les documents
                reçus avant la date limite.
              </p>
              {result && result.sellersGivenDeadline > 0 && (
                <p role="status" className="text-[12px] text-on-surface">
                  {result.sellersGivenDeadline} cuisinier{result.sellersGivenDeadline > 1 ? "s ont" : " a"} reçu un
                  délai de 14 jours.
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3 text-sm text-on-surface">
              <p className="text-[13px] text-on-surface-variant">
                Désactivée : les cuisiniers sont validés sans pièce d’identité. Active-la seulement quand la version
                1.0.4 de l’app est en ligne sur l’App Store et Google Play.
              </p>
              <Button className="w-fit" onClick={() => setConfirming(true)}>
                Exiger la pièce d’identité
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {confirming && (
        <Dialog open onOpenChange={(open) => !open && !enable.isPending && setConfirming(false)}>
          <DialogContent className="w-[calc(100vw-2rem)] sm:w-full">
            <DialogTitle>Exiger la pièce d’identité des cuisiniers ?</DialogTitle>
            <DialogDescription asChild>
              <div className="flex flex-col gap-2 text-[13px]">
                <p>
                  Les nouveaux cuisiniers envoient leur pièce d’identité et un selfie à l’inscription, et ne pourront
                  publier qu’après ta validation.
                </p>
                <p>
                  Les cuisiniers déjà validés sans pièce reçoivent 14 jours pour l’envoyer (notification et e-mail).
                  Ils continuent à vendre pendant ce délai ; après, leurs plats sont masqués jusqu’à la validation.
                </p>
                <p className="font-medium">Ce réglage ne peut pas être désactivé ici.</p>
              </div>
            </DialogDescription>
            {enable.error && (
              <p role="alert" className="text-[12px] text-error">
                {enable.error.message}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={enable.isPending}>
                Annuler
              </Button>
              <Button onClick={confirm} disabled={enable.isPending}>
                {enable.isPending ? "Activation…" : "Activer"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
