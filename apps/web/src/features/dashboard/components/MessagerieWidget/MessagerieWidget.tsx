import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Conversation = { id: string; nom: string | null; dernier_message: string | null };

/** Dernières conversations avec message. */
export async function MessagerieWidget() {
  const conversations = await apiFetch<Conversation[]>("/conversations", {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });
  const avecMessage = conversations.filter((c) => c.dernier_message).slice(0, 5);

  if (avecMessage.length === 0) return <p className="text-sm text-muted">Aucun message récent.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {avecMessage.map((c) => (
        <li key={c.id} className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold">{c.nom ?? "Conversation"}</span>
          <span className="truncate text-sm text-muted">{c.dernier_message}</span>
        </li>
      ))}
    </ul>
  );
}
