# Trilho a 2

Jogo web cooperativo 2D visto de cima para duas pessoas, passado numa floresta ilustrada que muda de bioma ao longo de **20 níveis** (20 temas, 200 desafios reais da vida a dois e 200 encontros/bosses).

Um dos jogadores responde aos dilemas que surgem ao longo do trilho e o outro analisa se aprova para conseguirem avançar juntos até ao Boss — onde enfrentam uma batalha em **Flash Round** com um máximo de **5 segundos** por etapa para responder e aprovar ou bloquear armadilhas.

---

## Funcionalidades

- **Vista de cima 2D (Top-Down) em Canvas:** trilho sinuoso na floresta com duas faixas lado a lado, copas de árvores em camadas, vinhas, cogumelos, flores silvestres, pedras, borboletas e transições de bioma por nível.
- **Cooperação Assimétrica:** os papéis alternam a cada marco — **Respondedor** (escolhe a abordagem e pode adicionar nota pessoal) e **Analisador** (aprova para progredir ou pede nova resposta).
- **Batalha com o Boss (Flash Round — 5s):** rondas rápidas com cronómetro máximo de 5,0 segundos para responder (`1`/`2`/`3` ou toque/clique) e 5,0 segundos para aprovar ataques saudáveis (`Enter`/`E`) ou bloquear armadilhas (`Backspace`/`Q`).
- **20 Níveis & 200 Desafios:** de *Comunicação e Silêncios* e *Finanças e Gestão Doméstica* até *Crescimento Pessoal, Ambição e Ritmos Diferentes*, com opção de Modo Livre para desbloquear todos os níveis.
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

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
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

Copia o ficheiro de exemplo `deploy/nginx.conf.example` para `/etc/nginx/sites-available/trilho-a-2` e ajusta `server_name` para o teu domínio:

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
