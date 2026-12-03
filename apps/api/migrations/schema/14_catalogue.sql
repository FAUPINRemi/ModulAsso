-- Catalogue commun à toute la plateforme : rôles et modules.
-- Sans ces lignes, aucune asso ne peut avoir de dirigeant ni activer de module.
-- Un module pas encore développé reste "disponible = false" : il n'apparaît pas aux structures.

INSERT INTO role (code, libelle) VALUES
  ('dirigeant', 'Dirigeant'),
  ('responsable', 'Responsable'),
  ('benevole', 'Bénévole')
ON CONFLICT (code) DO NOTHING;

INSERT INTO module (code, nom, description, version, est_socle, disponible) VALUES
  ('planning', 'Planning', 'Agenda, disponibilités, tâches et groupes.', '1.0', false, true),
  ('stock', 'Stock', 'Articles, lots et dates de péremption.', '1.0', false, true),
  ('messagerie', 'Messagerie', 'Conversations de groupe.', '1.0', false, true),
  ('echeances', 'Rappels', 'Formations, contrôles et péremptions à ne pas oublier.', '1.0', false, false),
  ('materiel', 'Matériel', 'Inventaire et prêts.', '1.0', false, false),
  ('import', 'Import', 'Importer un fichier Excel ou CSV.', '1.0', false, false)
ON CONFLICT (code) DO NOTHING;
