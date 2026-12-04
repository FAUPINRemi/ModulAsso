/** "2026-12-10" et "18:30" à l'heure de Paris, en ISO UTC (gère l'heure d'été). null si invalide. */
export function parisVersIso(date: string, heure: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(heure)) return null;
  const naif = new Date(`${date}T${heure}:00Z`);
  if (Number.isNaN(naif.getTime())) return null;
  const paris = new Date(naif.toLocaleString("en-US", { timeZone: "Europe/Paris" }));
  const utc = new Date(naif.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(naif.getTime() - (paris.getTime() - utc.getTime())).toISOString();
}
