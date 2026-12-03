import "server-only";
import { apiFetch } from "@/lib/api";
import { jetonAcces } from "@/lib/session";

export type StatutStructure = "en_attente" | "active" | "refusee" | "suspendue";

export type StructureAdmin = {
  id: string;
  nom: string;
  type: string;
  identifiant_officiel: string | null;
  statut: StatutStructure;
  cree_le: string;
  membres: number;
  evenements_a_venir: number;
  dirigeant_email: string | null;
  dirigeant_nom: string | null;
};

export type TableauAdmin = {
  stats: {
    structures_actives: number;
    demandes_en_attente: number;
    structures_suspendues: number;
    utilisateurs: number;
    nouveaux_utilisateurs_30j: number;
    membres_actifs: number;
    evenements_a_venir: number;
  };
  structures: StructureAdmin[];
};

export const tableauAdmin = async () => apiFetch<TableauAdmin>("/admin/tableau", { jeton: await jetonAcces() });

export { lireMoi } from "@/lib/moi";
