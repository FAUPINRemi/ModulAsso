-- Module messagerie (8 tables) : chat de groupe, fichiers S3, appels LiveKit.
-- Une conversation par équipe, groupe ou événement, plus les conversations libres.

CREATE TABLE conversation (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  structure_id uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  type         varchar(10) NOT NULL CHECK (type IN ('equipe', 'groupe', 'evenement', 'libre')),
  equipe_id    uuid,
  groupe_id    uuid,
  evenement_id uuid,
  nom          varchar(150),
  archivee_le  timestamptz,
  cree_par     uuid NOT NULL,
  cree_le      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (structure_id, id),
  CHECK ((type = 'equipe') = (equipe_id IS NOT NULL)),
  CHECK ((type = 'groupe') = (groupe_id IS NOT NULL)),
  CHECK ((type = 'evenement') = (evenement_id IS NOT NULL)),
  FOREIGN KEY (structure_id, cree_par) REFERENCES membre (structure_id, id),
  FOREIGN KEY (structure_id, equipe_id) REFERENCES equipe (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, groupe_id) REFERENCES groupe (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, evenement_id) REFERENCES evenement (structure_id, id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX conversation_une_par_equipe ON conversation (structure_id, equipe_id) WHERE type = 'equipe';
CREATE UNIQUE INDEX conversation_une_par_groupe ON conversation (structure_id, groupe_id) WHERE type = 'groupe';
CREATE UNIQUE INDEX conversation_une_par_evenement ON conversation (structure_id, evenement_id) WHERE type = 'evenement';

CREATE TABLE conversation_participant (
  structure_id          uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  conversation_id       uuid NOT NULL,
  membre_id             uuid NOT NULL,
  lu_jusqua_message_id  uuid,
  sourdine              boolean NOT NULL DEFAULT false,
  rejoint_le            timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, membre_id),
  FOREIGN KEY (structure_id, conversation_id) REFERENCES conversation (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, membre_id) REFERENCES membre (structure_id, id) ON DELETE CASCADE
);
CREATE INDEX conversation_participant_structure_id_idx ON conversation_participant (structure_id);
CREATE INDEX conversation_participant_membre_id_idx ON conversation_participant (membre_id);

CREATE TABLE message (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  structure_id    uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  conversation_id uuid NOT NULL,
  membre_id       uuid NOT NULL,
  parent_id       uuid,
  contenu         text NOT NULL,
  modifie_le      timestamptz,
  supprime_le     timestamptz,
  cree_le         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (structure_id, id),
  FOREIGN KEY (structure_id, conversation_id) REFERENCES conversation (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, membre_id) REFERENCES membre (structure_id, id),
  FOREIGN KEY (structure_id, parent_id) REFERENCES message (structure_id, id) ON DELETE SET NULL (parent_id)
);
CREATE INDEX message_conversation_id_cree_le_idx ON message (conversation_id, cree_le DESC);
CREATE INDEX message_parent_id_idx ON message (parent_id);

CREATE TABLE message_mention (
  structure_id uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  message_id   uuid NOT NULL,
  membre_id    uuid NOT NULL,
  PRIMARY KEY (message_id, membre_id),
  FOREIGN KEY (structure_id, message_id) REFERENCES message (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, membre_id) REFERENCES membre (structure_id, id) ON DELETE CASCADE
);
CREATE INDEX message_mention_structure_id_idx ON message_mention (structure_id);
CREATE INDEX message_mention_membre_id_idx ON message_mention (membre_id);

-- Fichiers S3 (MinIO) : annoncés puis confirmés après l'envoi signé, vérifiés par le worker
-- (vrai type, ClamAV, ffprobe) avant d'être affichables. Sert aussi aux photos de profil et aux imports.
CREATE TABLE fichier (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  structure_id  uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  membre_id     uuid NOT NULL,
  nom           varchar(255) NOT NULL,
  type_mime     varchar(100),
  taille_octets bigint CHECK (taille_octets >= 0),
  cle_s3        varchar(500) NOT NULL UNIQUE,
  contexte      varchar(20) NOT NULL CHECK (contexte IN ('documents', 'message', 'photo_profil', 'import')),
  statut        varchar(20) NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'verifie', 'refuse')),
  cree_le       timestamptz NOT NULL DEFAULT now(),
  verifie_le    timestamptz,
  UNIQUE (structure_id, id),
  FOREIGN KEY (structure_id, membre_id) REFERENCES membre (structure_id, id)
);
CREATE INDEX fichier_structure_id_contexte_idx ON fichier (structure_id, contexte);

CREATE TABLE message_fichier (
  structure_id uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  message_id   uuid NOT NULL,
  fichier_id   uuid NOT NULL,
  PRIMARY KEY (message_id, fichier_id),
  FOREIGN KEY (structure_id, message_id) REFERENCES message (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, fichier_id) REFERENCES fichier (structure_id, id) ON DELETE CASCADE
);
CREATE INDEX message_fichier_structure_id_idx ON message_fichier (structure_id);
CREATE INDEX message_fichier_fichier_id_idx ON message_fichier (fichier_id);

-- Visio LiveKit : 10 personnes max par appel, vérifié par le service (pas de CHECK agrégé ici).
CREATE TABLE appel (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  structure_id    uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  conversation_id uuid NOT NULL,
  lance_par       uuid NOT NULL,
  demarre_le      timestamptz NOT NULL DEFAULT now(),
  termine_le      timestamptz,
  UNIQUE (structure_id, id),
  FOREIGN KEY (structure_id, conversation_id) REFERENCES conversation (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, lance_par) REFERENCES membre (structure_id, id)
);
CREATE INDEX appel_conversation_id_idx ON appel (conversation_id);

CREATE TABLE appel_participant (
  structure_id uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  appel_id     uuid NOT NULL,
  membre_id    uuid NOT NULL,
  rejoint_le   timestamptz NOT NULL DEFAULT now(),
  quitte_le    timestamptz,
  PRIMARY KEY (appel_id, membre_id),
  FOREIGN KEY (structure_id, appel_id) REFERENCES appel (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, membre_id) REFERENCES membre (structure_id, id)
);
CREATE INDEX appel_participant_structure_id_idx ON appel_participant (structure_id);
CREATE INDEX appel_participant_membre_id_idx ON appel_participant (membre_id);
