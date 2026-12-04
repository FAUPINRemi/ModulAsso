-- Événement : nombre de personnes attendues (facultatif) et liste « À prévoir » (matériel ou document à apporter).
-- Le matériel reste en texte libre tant que le module Matériel n'est pas développé.

ALTER TABLE evenement ADD COLUMN nb_personnes integer CHECK (nb_personnes BETWEEN 1 AND 999);

CREATE TABLE evenement_a_prevoir (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  structure_id uuid NOT NULL REFERENCES structure ON DELETE CASCADE,
  evenement_id uuid NOT NULL,
  type         varchar(10) NOT NULL CHECK (type IN ('materiel', 'document')),
  libelle      varchar(150) NOT NULL CHECK (length(btrim(libelle)) > 0),
  quantite     integer CHECK (quantite BETWEEN 1 AND 999),
  membre_id    uuid,
  fait         boolean NOT NULL DEFAULT false,
  cree_le      timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (structure_id, evenement_id) REFERENCES evenement (structure_id, id) ON DELETE CASCADE,
  FOREIGN KEY (structure_id, membre_id) REFERENCES membre (structure_id, id) ON DELETE SET NULL (membre_id)
);
CREATE INDEX evenement_a_prevoir_structure_id_idx ON evenement_a_prevoir (structure_id);
CREATE INDEX evenement_a_prevoir_evenement_id_idx ON evenement_a_prevoir (evenement_id);

ALTER TABLE evenement_a_prevoir ENABLE ROW LEVEL SECURITY;
CREATE POLICY isolation ON evenement_a_prevoir
  USING (structure_id = structure_courante())
  WITH CHECK (structure_id = structure_courante());
