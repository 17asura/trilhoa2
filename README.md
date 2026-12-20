# Trilho a 2

Jogo web cooperativo 2D visto de cima para duas pessoas, passado numa floresta ilustrada que muda de bioma ao longo de **20 níveis** (20 temas e **300 perguntas coerentes de escolha múltipla** ligadas aos desafios da vida a dois e bosses temáticos).

Um dos jogadores escolhe a sua resposta e o outro tenta adivinhar o que o parceiro escolheu para avançarem juntos no trilho. Pelo caminho surgem **obstáculos interativos** que dão bónus (pontos para a loja, corações extras, escudos e poder) e uma **Loja Cosmética** para comprar e equipar chapéus, trajes, companheiros e rastos. Na clareira final enfrentam o Boss numa batalha de escolha múltipla em **Flash Round** com um máximo de **5 segundos** por etapa.

---

## Funcionalidades

- **Vista de cima 2D (Top-Down) em Canvas:** trilho sinuoso na floresta com duas faixas lado a lado, copas de árvores em camadas, vinhas, cogumelos, flores silvestres, pedras, borboletas e transições de bioma por nível.
- **Cooperação "Adivinha o Par" (Escolha Múltipla):** em cada marco, o Respondedor escolhe secretamente entre 4 opções (com ecrã de passagem privado no modo local) e o parceiro tenta adivinhar a sua escolha.
- **Perguntas Sempre Diferentes:** cada um dos 20 níveis tem um banco de 15 perguntas coerentes com o tema; a cada início de jogo o sorteio prioriza perguntas não vistas e baralha as opções.
- **Obstáculos com Bónus no Trilho:** obstáculos destrutíveis pelo caminho (tecla `E`, toque no obstáculo ou botão de ataque) recompensam com **+150 pontos**, **+1 Coração**, **Escudo Boss** ou **+15% Dano Boss**.
- **Batalha com o Boss (Flash Round — 5s):** escolha múltipla rápida igual à do trilho, com cronómetro máximo de **5,0 segundos** para escolher (`1`–`4` ou toque) e **5,0 segundos** para o par adivinhar.
- **Loja Cosmética:** gasta os pontos ganhos para comprar e equipar **Chapéus** (Cogumelo, Coroa de Flores, Explorador, Coroa Real), **Trajes**, **Companheiros** (Borboleta, Pirilampo, Raposinha) e **Rastos** visíveis nos retratos e no mapa 2D.
- **Protagonistas, Conta & Onboarding:** registo/login ou entrada rápida como convidado com progresso persistido, escolha e personalização de nomes do **Menino** e da **Menina**, menu principal, mapa dos 20 temas e **Tour Inicial** interativo.
- **2 Modos de Jogo:**
  - **Mesmo Ecrã (Local):** `WASD` (Jogador 1) + `Setas` (Jogador 2), `Espaço`, toque/arrasto no caminho ou botões no ecrã.
  - **Multiplayer Online (À Distância):** criação de sala com código de 4 caracteres, link direto de convite (`/?sala=XXXX`), sincronização em tempo real por WebSockets (`/ws`) e recuperação automática de estado se o par entrar a meio do nível.
- **Responsivo para Mobile e Desktop:** câmara com zoom adaptado a ecrãs estreitos, controlos táteis no trilho e HUD otimizada.

---

## Requisitos

- **Node.js** 18+ (recomendado 20 LTS ou superior)
- **npm**

---

## Como correr localmente

1. **Clonar o repositório e instalar dependências:**

   ```bash
   git clone <URL_DO_REPOSITORIO>
   cd game
   npm install
   ```

2. **Modo de desenvolvimento (com hot-reload):**

   ```bash
   npm run dev
   ```

   Abre `http://localhost:3000` no navegador.

3. **Modo de produção local:**

   ```bash
   npm run build
   npm start
   ```

   O servidor arranca por omissão na porta `3000` (configurável com a variável de ambiente `PORT`).

---

## Comandos disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia Express + WebSockets + Vite em modo desenvolvimento na porta `3000`. |
| `npm run build` | Compila o frontend React/Vite para `dist/`. |
| `npm start` | Serve a versão compilada (`dist/`), API e WebSockets em produção (`--prod`). |
| `npm run pm2:start` | Pergunta a porta no terminal (ou aceita `--port <n>`) e arranca o PM2 (`--update-env`). |
| `npm run typecheck` | Executa `tsc --noEmit` para validar tipos TypeScript. |
| `npm test` | Corre a suíte de testes automatizados em `tests/app.test.mjs`. |

---

## Deploy em Produção (Ubuntu + Nginx + PM2)

A aplicação usa salas multiplayer em memória e armazenamento local em `data/db.json`, pelo que o PM2 deve correr com **1 instância em modo `fork`** (já configurado em `ecosystem.config.cjs`).

### 1. Preparar o projeto no servidor Ubuntu

```bash
npm ci
npm run build
```

### 2. Iniciar com PM2

Instala o PM2 globalmente (caso ainda não tenhas):

```bash
npm install -g pm2
```

**Opção A — Escolher a porta interativamente no terminal (recomendado):**

```bash
npm run pm2:start
```

O comando pergunta no terminal em que porta queres correr a aplicação (por omissão `3000`) e arranca o PM2 já com `--update-env`. Também podes indicar logo a porta por parâmetro:

```bash
npm run pm2:start -- --port 4000
```

**Opção B — Iniciar diretamente com o comando `pm2`:**

```bash
# Porta por omissão (3000)
pm2 start ecosystem.config.cjs

# Ou escolhendo outra porta no terminal (ex.: 4000)
PORT=4000 pm2 start ecosystem.config.cjs --update-env
```

Guardar arranque automático após iniciar:

```bash
pm2 save
pm2 startup
```

Comandos úteis do PM2:

```bash
pm2 status
pm2 logs trilho-a-2
pm2 restart trilho-a-2
```

### 3. Configurar o Nginx (HTTP + WebSocket `/ws`)

Copia o ficheiro de exemplo `deploy/nginx.conf.example` para `/etc/nginx/sites-available/trilho-a-2`, ajusta `server_name` para o teu domínio e, se tiveres escolhido uma porta diferente de `3000` ao iniciar o PM2, atualiza a porta em `proxy_pass http://127.0.0.1:<PORTA>;` (nos blocos `location /ws` e `location /`):

```bash
sudo cp deploy/nginx.conf.example /etc/nginx/sites-available/trilho-a-2
sudo nano /etc/nginx/sites-available/trilho-a-2
sudo ln -s /etc/nginx/sites-available/trilho-a-2 /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

> **HTTPS recomendado (Certbot):**
> ```bash
> sudo certbot --nginx -d teu-dominio.pt
> ```
> Quando servido por `https://`, o cliente liga automaticamente por `wss://` para o multiplayer à distância e gera links de convite (`https://teu-dominio.pt/?sala=XXXX`).

---

## Estrutura do Projeto

```text
├── deploy/
│   └── nginx.conf.example      # Configuração Nginx com proxy HTTP + WebSocket (/ws)
├── scripts/
│   └── pm2-start.mjs           # Arranque PM2 interativo com seleção de porta no terminal
├── server/
│   ├── index.js                # Servidor Express (API, estáticos/Vite, healthcheck)
│   ├── rooms.js                # Servidor WebSocket de salas multiplayer + heartbeat
│   └── store.js                # Gestão de contas, sessões e persistência em data/db.json
├── src/
│   ├── components/             # Login, Menu, Escolha de Protagonista, Tour, Níveis, Encontros e Boss
│   ├── data/                   # 20 níveis e 200 problemas/bosses temáticos
│   ├── engine/                 # Motor 2D top-down em Canvas e sprites do Menino/Menina
│   ├── types/                  # Definições TypeScript do jogo
│   └── utils/                  # Cliente API e sintetizador de áudio Web Audio
├── tests/
│   └── app.test.mjs            # Testes de integridade dos 200 problemas, auth e WebSockets
├── ecosystem.config.cjs        # Configuração PM2 (1 instância fork)
└── package.json
```

---

## Armazenamento de Dados

- As contas registadas, sessões e progresso dos jogadores são guardados automaticamente em `data/db.json` (criado no primeiro arranque e ignorado pelo `.gitignore`).
- Contas temporárias de convidado com mais de 7 dias são limpas automaticamente.
