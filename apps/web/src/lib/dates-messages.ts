// Dates des messages et notifications, toujours à l'heure de Paris (serveur et navigateur).
const PARIS = "Europe/Paris";

const formateur = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: PARIS, ...o });
const HEURE = formateur({ hour: "2-digit", minute: "2-digit" });
const CLE = formateur({ year: "numeric", month: "2-digit", day: "2-digit" });
const JOUR_LONG = formateur({ weekday: "long", day: "numeric", month: "long" });
const JOUR_COURT = formateur({ day: "numeric", month: "short" });

/** "14:32". */
export const heureCourte = (iso: string) => HEURE.format(new Date(iso));

/** Clé du jour à Paris ("03/12/2026"), pour grouper par jour. */
export const cleJour = (iso: string | Date) => CLE.format(new Date(iso));

const decaler = (d: Date, jours: number) => new Date(d.getTime() + jours * 86_400_000);

/** Séparateur du fil : « Aujourd'hui », « Hier » ou « samedi 12 décembre ». */
export function libelleJour(iso: string, maintenant = new Date()): string {
  const cle = cleJour(iso);
  if (cle === cleJour(maintenant)) return "Aujourd'hui";
  if (cle === cleJour(decaler(maintenant, -1))) return "Hier";
  const texte = JOUR_LONG.format(new Date(iso));
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** Heure dans les listes : « 14:32 » aujourd'hui, « Hier », sinon « 12 déc. ». */
export function momentListe(iso: string, maintenant = new Date()): string {
  const cle = cleJour(iso);
  if (cle === cleJour(maintenant)) return heureCourte(iso);
  if (cle === cleJour(decaler(maintenant, -1))) return "Hier";
  return JOUR_COURT.format(new Date(iso));
}
