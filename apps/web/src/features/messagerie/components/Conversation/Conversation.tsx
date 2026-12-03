import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/data/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { envoyerMessageAction } from "@/features/messagerie/actions";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Message = { id: string; contenu: string; nom: string; prenom: string; cree_le: string };

/** Fil de discussion d'une conversation : messages et envoi. Partagée bureau/mobile. */
export async function Conversation({ id }: { id: string }) {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const messages = await apiFetch<Message[]>(`/conversations/${id}/messages`, { jeton, structureId });

  return (
    <>
      <PageHeader title="Conversation" />

      {messages.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Aucun message" text="Écris le premier message." />
      ) : (
        <ul className="mb-4 flex flex-col gap-2">
          {messages.map((m) => (
            <li key={m.id}>
              <Card>
                <p className="text-sm font-semibold">
                  {m.prenom} {m.nom}
                </p>
                <p className="mt-1">{m.contenu}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <form action={envoyerMessageAction} className="flex items-end gap-2">
        <input type="hidden" name="conversation_id" value={id} />
        <input
          name="contenu"
          required
          placeholder="Écrire un message..."
          className="flex-1 rounded-xl border border-line px-3 py-2.5 text-sm"
        />
        <Button type="submit" size="md">
          Envoyer
        </Button>
      </form>
    </>
  );
}
