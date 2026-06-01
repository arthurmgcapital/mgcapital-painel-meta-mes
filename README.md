# Painel MG Capital — Produção do Mês

Painel ao vivo das equipes **Fênix** (roxo) e **Athenas** (dourado). Todos os campos são
editáveis clicando direto na tela, salvam automaticamente e sincronizam entre todos os
dispositivos abertos (polling a cada 4 segundos).

Tudo roda em **um único servidor Node/Express**, que serve o HTML e a API juntos. Como
a página e a API ficam no mesmo endereço, não há nenhuma configuração de CORS para fazer.

## Como funciona

- `GET  /api/painel` → devolve o último JSON salvo (carregar).
- `POST /api/painel` → salva o JSON enviado (salvar). Mescla com o que já existe.
- `/` → serve o painel (`public/index.html`).
- Os dados ficam num arquivo simples (`data.json`).

O HTML já vem com `SYNC_URL = "/api/painel"` configurado.

## Rodar no seu computador (teste)

Pré-requisito: Node.js 18 ou superior.

```bash
npm install
npm start
```

Abra http://localhost:3000

## Publicar no Render (recomendado — deploy automático pelo Git)

1. Crie um repositório no GitHub e suba esta pasta:
   ```bash
   git init
   git add .
   git commit -m "Painel MG Capital"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/mgcapital-painel.git
   git push -u origin main
   ```
2. Acesse https://render.com e faça login com o GitHub.
3. **New + → Web Service** e selecione o repositório.
4. O Render lê o arquivo `render.yaml` automaticamente. Se pedir manualmente:
   - Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Plan: **Free**
5. Clique em **Deploy**. Em poucos minutos sai uma URL tipo
   `https://mgcapital-painel.onrender.com` — é o painel já no ar.

A partir daí, **toda vez que você der `git push`, o Render publica sozinho**. Você nunca
mais envia arquivo manualmente: edita, faz push, e aparece para todos.

## Autenticação de edição (opcional, recomendado)

Por padrão qualquer pessoa com o link pode editar. Para restringir:

1. No Render, em **Environment**, crie a variável `EDIT_TOKEN` com uma senha sua.
2. No arquivo `public/index.html`, coloque o mesmo valor em:
   ```js
   const SYNC_TOKEN = "sua-senha-aqui";
   ```
3. Faça `git push`. Agora só quem tem o token consegue salvar; visualizar continua livre.

## Manter os dados entre deploys (importante)

No plano gratuito do Render o disco é temporário: a cada novo deploy ou após o serviço
"dormir", o `data.json` volta ao padrão. Os valores não somem das telas já abertas (o
HTML guarda uma cópia local), mas um servidor recém-iniciado mostra os valores padrão até
alguém editar de novo.

Para dados 100% persistentes, crie um **disco** no Render e aponte o arquivo para ele:

1. No Render: **Disks → Add Disk**, mount path `/var/data`, 1 GB.
2. Crie a variável de ambiente `DATA_FILE` = `/var/data/painel.json`.

(As linhas correspondentes já estão comentadas no `render.yaml` como referência.)

## Estrutura

```
mgcapital-painel/
├── server.js          # backend Express (HTML + API)
├── package.json
├── render.yaml        # configuração de deploy no Render
├── .gitignore
└── public/
    └── index.html     # o painel
```
