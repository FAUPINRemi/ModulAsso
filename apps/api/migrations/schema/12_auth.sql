-- Liste des jetons de rafraîchissement révoqués (déconnexion). Pas de structure_id :
-- un jeton est propre à un utilisateur, pas à une structure. Purgée par la tâche
-- nocturne du journal (jti expirés inutiles à garder).
CREATE TABLE jeton_revoque (
  jti        uuid PRIMARY KEY,
  expire_le  timestamptz NOT NULL
);
CREATE INDEX jeton_revoque_expire_le_idx ON jeton_revoque (expire_le);
