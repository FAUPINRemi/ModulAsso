export type ConversationResume = {
  id: string;
  type: string;
  nom: string;
  evenement_id: string | null;
  evenement_debut: string | null;
  dernier_message: string | null;
  dernier_message_le: string | null;
  dernier_auteur: string | null;
  dernier_de_moi: boolean | null;
  non_lus: number;
  participants: number;
};

export type Participant = { membre_id: string; prenom: string | null; nom: string | null; role_code: string };

export type ConversationDetail = {
  id: string;
  type: string;
  nom: string;
  evenement_id: string | null;
  evenement_debut: string | null;
  participants: Participant[];
  mon_membre_id: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  contenu: string;
  membre_id: string;
  cree_le: string;
  prenom: string | null;
  nom: string | null;
  role_code: string;
  est_moi?: boolean;
};

export const ROLES_COURTS: Record<string, string> = {
  dirigeant: "Dirigeant",
  responsable: "Responsable",
  benevole: "Bénévole",
};

export const nomPersonne = (p: { prenom: string | null; nom: string | null }) =>
  [p.prenom, p.nom].filter(Boolean).join(" ") || "Membre";
