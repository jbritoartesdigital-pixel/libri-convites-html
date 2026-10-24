CREATE TABLE IF NOT EXISTS presentes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  observacao TEXT NOT NULL DEFAULT '',
  reservado_por TEXT,
  reservado_em TEXT,
  criado_em TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_presentes_disponiveis ON presentes(reservado_por,id);
