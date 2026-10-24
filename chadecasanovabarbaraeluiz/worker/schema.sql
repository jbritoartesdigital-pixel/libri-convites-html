CREATE TABLE IF NOT EXISTS cha_barbara_luiz_presentes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  observacao TEXT NOT NULL DEFAULT '',
  reservado_por TEXT,
  reservado_em TEXT,
  criado_em TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_cha_barbara_luiz_disponiveis ON cha_barbara_luiz_presentes(reservado_por,id);
