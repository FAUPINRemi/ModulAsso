import { WidgetGrid, type Widget } from "@/components/dashboard/WidgetGrid";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeconnexionBouton } from "@/features/auth/components/DeconnexionBouton";
import { MessagerieWidget } from "@/features/dashboard/components/MessagerieWidget";
import { StockWidget } from "@/features/dashboard/components/StockWidget";
import { TachesWidget } from "@/features/dashboard/components/TachesWidget";
import { apiFetch } from "@/lib/api";
import { modulesActifs } from "@/lib/modules";
import { jetonAcces } from "@/lib/session";

type Profil = { email: string; nom: string | null; prenom: string | null };

/** Tableau de bord : un widget par module actif. */
export async function TableauDeBord() {
  const jeton = await jetonAcces();
  const [profil, modules] = await Promise.all([apiFetch<Profil>("/moi", { jeton }), modulesActifs()]);
  const nom = [profil.prenom, profil.nom].filter(Boolean).join(" ") || profil.email;

  const widgets: Widget[] = [];
  if (modules.has("planning")) widgets.push({ id: "taches", title: "Tâches à faire", content: <TachesWidget /> });
  if (modules.has("stock")) widgets.push({ id: "stock", title: "Alertes de stock", content: <StockWidget /> });
  if (modules.has("messagerie")) widgets.push({ id: "messagerie", title: "Derniers messages", content: <MessagerieWidget /> });

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle={`Bonjour, ${nom}.`} actions={<DeconnexionBouton />} />
      {widgets.length === 0 ? (
        <p className="text-sm text-muted">Aucun module actif pour l'instant.</p>
      ) : (
        <WidgetGrid widgets={widgets} storageKey="tableau-de-bord" />
      )}
    </>
  );
}
