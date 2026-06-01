// Painel MG Capital — backend de sincronização
// Serve o HTML estático e expõe a API /api/painel (GET para carregar, POST para salvar).
// Como o HTML é servido pelo mesmo servidor, a sincronização é same-origin (sem dor de cabeça com CORS).

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Onde o JSON fica salvo. Em produção, aponte DATA_FILE para um disco persistente
// (ex.: /var/data/painel.json no Render) para os dados não se perderem em cada deploy.
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data.json");

// Token opcional para restringir QUEM pode editar (POST). Leitura (GET) é sempre pública.
// Defina a variável de ambiente EDIT_TOKEN no servidor e o mesmo valor em SYNC_TOKEN no HTML.
const EDIT_TOKEN = process.env.EDIT_TOKEN || "";

// Valores padrão exibidos quando ainda não há nada salvo.
const DEFAULTS = {
  titulo: "PRODUÇÃO DO MÊS",
  mes: "MAIO 2026",
  f_meta: "R$ 0,00",
  f_prod: "R$ 0,00",
  f_falt: "R$ 0,00",
  a_meta: "R$ 0,00",
  a_prod: "R$ 0,00",
  a_falt: "R$ 0,00",
};

app.use(cors());                       // aceita requisições de qualquer origem
app.use(express.json({ limit: "1mb" })); // faz o parse do corpo JSON
app.use(express.static(path.join(__dirname, "public"))); // serve public/index.html em "/"

function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch (e) {
    return { ...DEFAULTS };
  }
}

function writeData(obj) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2));
}

// GET — devolve o último JSON salvo (carregar dados)
app.get("/api/painel", (req, res) => {
  res.json(readData());
});

// POST — salva o JSON enviado (salvar dados)
app.post("/api/painel", (req, res) => {
  if (EDIT_TOKEN && req.get("x-edit-token") !== EDIT_TOKEN) {
    return res.status(401).json({ ok: false, error: "nao autorizado" });
  }
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({ ok: false, error: "json invalido" });
  }
  // mescla com o que já existe, para não apagar chaves não enviadas
  const merged = { ...readData(), ...req.body };
  writeData(merged);
  res.json({ ok: true });
});

// Checagem de saúde simples
app.get("/health", (req, res) => res.json({ ok: true }));

// Garante que o arquivo de dados exista na primeira execução
if (!fs.existsSync(DATA_FILE)) writeData(DEFAULTS);

app.listen(PORT, () => {
  console.log(`Painel MG Capital rodando na porta ${PORT}`);
  console.log(`Dados em: ${DATA_FILE}`);
  console.log(`Auth de edição: ${EDIT_TOKEN ? "ATIVA" : "desativada"}`);
});
