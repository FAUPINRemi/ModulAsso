import { Bell } from "lucide-react";
import Link from "next/link";
import { textePastille } from "@/components/ui/Pastille";
import { compteurs } from "@/lib/compteurs";

/** Bouton Notifications des accueils, avec le nombre de non lues (mis à jour en direct par TempsReel). */
export async function Cloche({ href, className }: { href: string; className: string }) {
  const { notifications } = await compteurs();
  const libelle = notifications > 0 ? `Notifications, ${notifications} non lue${notifications > 1 ? "s" : ""}` : "Notifications";

  return (
    <Link href={href} aria-label={libelle} className={`relative ${className}`}>
      <Bell className="size-5" aria-hidden />
      {notifications > 0 && (
        <span aria-hidden className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs leading-none font-bold text-card">
          {textePastille(notifications)}
        </span>
      )}
    </Link>
  );
}
