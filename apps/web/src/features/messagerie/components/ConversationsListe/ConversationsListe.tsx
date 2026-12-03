import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/data/EmptyState";
import { FormField } from "@/components/forms/FormField";
import { PageHeader } from "@/components/layout/PageHeader";
import { creerConversationAction } from "@/features/messagerie/actions";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Conversation = { id: string; type: string; nom: string | null; dernier_message: string | null; dernier_message_le: string | null };
type Membre = { id: string; nom: string; prenom: string };

/** Liste des conversations du membre, avec création d'une conversation libre. Partagée bureau/mobile. */
export async function ConversationsListe() {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const [conversations, membres] = await Promise.all([
    apiFetch<Conversation[]>("/conversations", { jeton, structureId }),
    apiFetch<Membre[]>("/membres", { jeton, structureId }),
  ]);

  return (
    <>
      <PageHeader title="Messagerie" subtitle="Tes conversations." />

      <Card className="mb-4">
        <form action={creerConversationAction} className="flex flex-col gap-3">
          <FormField label="Nom de la conversation" hint="Facultatif">
            {(field) => <input {...field} name="nom" className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
          </FormField>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-semibold text-ink">Avec qui ?</legend>
            <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto">
              {membres.map((m) => (
                <label key={m.id} className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" name="participant_ids" value={m.id} className="size-4" />
                  {m.prenom} {m.nom}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" size="md" className="self-start">
            Démarrer la conversation
          </Button>
        </form>
      </Card>

      {conversations.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Aucune conversation" text="Démarre une conversation avec d'autres membres." />
      ) : (
        <ul className="flex flex-col gap-2">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link href={`/messagerie/${c.id}`}>
                <Card className="hover:bg-brand-50/50">
                  <p className="font-semibold">{c.nom ?? "Conversation"}</p>
                  <p className="truncate text-sm text-muted">{c.dernier_message ?? "Aucun message pour l'instant."}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
