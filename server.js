// Painel MG Capital — backend de sincronização
// Serve o HTML estático e expõe a API /api/painel (GET para carregar, POST para salvar).
//
// PERSISTÊNCIA DOS DADOS:
//  - Se as variáveis UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN existirem,
//    os dados são salvos no banco Upstash Redis (NÃO se perdem em reinício/deploy).
//  - Se não existirem, cai no modo arquivo local (bom pra testar no PC).

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// ---- Persistência ----
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data.json");
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || "";
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || "";
const USE_REDIS = !!(REDIS_URL && REDIS_TOKEN);
const REDIS_KEY = process.env.REDIS_KEY || "painel"; // nome da "gaveta" no banco

// Token opcional para restringir QUEM pode editar (POST). Leitura (GET) é sempre pública.
const EDIT_TOKEN = process.env.EDIT_TOKEN || "";

// Valores padrão exibidos quando ainda não há nada salvo.
const DEFAULTS = {
  titulo: "PRODUÇÃO DO MÊS",
  mes: "JUNHO 2026",
  f_meta: "R$ 0,00",
  f_prod: "R$ 0,00",
  f_falt: "R$ 0,00",
  a_meta: "R$ 0,00",
  a_prod: "R$ 0,00",
  a_falt: "R$ 0,00",
};

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ---- Comando genérico no Upstash via REST ----
async function redisCmd(cmd) {
  const r = await fetch(REDIS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error("Upstash HTTP " + r.status);
  return r.json(); // { result: ... }
}

async function readData() {
  if (USE_REDIS) {
    try {
      const { result } = await redisCmd(["GET", REDIS_KEY]);
      if (result) return { ...DEFAULTS, ...JSON.parse(result) };
      return { ...DEFAULTS };
    } catch (e) {
      console.error("Falha ao ler do Upstash:", e.message);
      return { ...DEFAULTS };
    }
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch (e) {
    return { ...DEFAULTS };
  }
}

async function writeData(obj) {
  if (USE_REDIS) {
    await redisCmd(["SET", REDIS_KEY, JSON.stringify(obj)]);
    return;
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2));
}

// GET — devolve o último JSON salvo (carregar dados)
app.get("/api/painel", async (req, res) => {
  res.json(await readData());
});

// POST — salva o JSON enviado (salvar dados)
app.post("/api/painel", async (req, res) => {
  if (EDIT_TOKEN && req.get("x-edit-token") !== EDIT_TOKEN) {
    return res.status(401).json({ ok: false, error: "nao autorizado" });
  }
  if (!req.body || typeof req.body !== "object") {
    return res.status(400).json({ ok: false, error: "json invalido" });
  }
  try {
    // mescla com o que já existe, para não apagar chaves não enviadas
    const merged = { ...(await readData()), ...req.body };
    await writeData(merged);
    res.json({ ok: true });
  } catch (e) {
    console.error("Falha ao salvar:", e.message);
    res.status(500).json({ ok: false, error: "falha ao salvar" });
  }
});

// Checagem de saúde simples
app.get("/health", (req, res) =>
  res.json({ ok: true, storage: USE_REDIS ? "upstash" : "arquivo" })
);

// Em modo arquivo, garante que o arquivo exista na primeira execução
if (!USE_REDIS && !fs.existsSync(DATA_FILE)) writeData(DEFAULTS);

app.listen(PORT, () => {
  console.log(`Painel MG Capital rodando na porta ${PORT}`);
  console.log(`Armazenamento: ${USE_REDIS ? "Upstash Redis (persistente)" : "arquivo local"}`);
  console.log(`Auth de edição: ${EDIT_TOKEN ? "ATIVA" : "desativada"}`);
});
