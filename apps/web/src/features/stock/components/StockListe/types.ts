export type Produit = {
  id: string;
  nom: string;
  unite: string;
  seuil_alerte: string | null;
  quantite: string;
  prochaine_peremption: string | null;
};

/** "3.000" devient "3", "2.500" devient "2,5". */
export const nombre = (v: string | null) => (v === null ? "—" : Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 3 }));
export const aRacheter = (p: Produit) => p.seuil_alerte !== null && Number(p.quantite) <= Number(p.seuil_alerte);
export const peremption = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${iso}T00:00:00Z`)) : "—";
/** Péremption dans les 30 jours : mise en avant. */
export const perimeBientot = (iso: string | null) => iso !== null && new Date(`${iso}T00:00:00Z`).getTime() - Date.now() < 30 * 86_400_000;
