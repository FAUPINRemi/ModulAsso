import { CalendarSync } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button/Button";
import { delierGoogleAction } from "@/features/agenda-google/actions";
import { etatLiaison } from "@/features/agenda-google/liaison";

const MESSAGES: Record<string, { texte: string; ton: string }> = {
  relie: { texte: "C'est fait : vos événements arrivent dans Google Agenda.", ton: "bg-ok-soft text-ok-strong" },
  erreur: { texte: "Google Agenda n'a pas été relié. Réessayez et acceptez l'accès à l'agenda.", ton: "bg-danger-soft text-danger-strong" },
  indisponible: { texte: "Google Agenda ne répond pas pour le moment. Réessayez plus tard.", ton: "bg-danger-soft text-danger-strong" },
};

/** Facultatif, en bas de l'agenda : voir ses inscriptions dans Google Agenda. */
export async function LiaisonGoogle({ mobile, retour }: { mobile: boolean; retour?: string }) {
  const { disponible, relie } = await etatLiaison();
  if (!disponible) return null;
  const message = retour ? MESSAGES[retour] : undefined;

  return (
    <section aria-label="Google Agenda" className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4">
      {message && <p role="status" className={`rounded-xl px-4 py-3 text-[15px] font-bold ${message.ton}`}>{message.texte}</p>}
      <div className="flex items-start gap-3">
        <CalendarSync className="mt-0.5 size-5 flex-none text-muted" aria-hidden />
        <p className="flex-1 text-[15px] text-ink">
          {relie
            ? "Relié à Google Agenda : les événements où vous êtes inscrit y sont ajoutés, et retirés si vous ne venez plus."
            : "Facultatif : retrouvez les événements où vous êtes inscrit dans votre Google Agenda."}
        </p>
      </div>
      {relie ? (
        <form action={delierGoogleAction}>
          <button type="submit" className="min-h-11 text-[15px] font-bold text-brand-700 hover:underline">Ne plus relier Google Agenda</button>
        </form>
      ) : (
        // Lien classique (pas de prefetch) : la route part vers Google.
        <a href={`/auth/agenda-google${mobile ? "?vue=mobile" : ""}`} className={buttonClasses("secondary", "md", false, "self-start")}>
          Relier Google Agenda
        </a>
      )}
    </section>
  );
}
