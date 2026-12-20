import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseValidPort } from '../server/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

/**
 * Parses CLI options for the PM2 launcher.
 * @param {string[]} argv
 */
export function parseCliArgs(argv = []) {
  const options = {
    port: undefined,
    noBuild: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') continue;

    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    if (arg === '--no-build') {
      options.noBuild = true;
      continue;
    }
    if (arg === '--dry-run') {
      options.dryRun = true;
      continue;
    }
    if (arg === '--port' || arg === '-p') {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('-')) {
        throw new Error('Falta o número da porta após --port / -p.');
      }
      options.port = parseValidPort(next);
      i++;
      continue;
    }
    if (arg.startsWith('--port=')) {
      options.port = parseValidPort(arg.slice('--port='.length));
      continue;
    }

    throw new Error(`Opção desconhecida "${arg}". Usa --help para ver as opções.`);
  }

  return options;
}

/**
 * Resolves the default port shown in the interactive terminal prompt.
 */
export function resolveDefaultPromptPort(env = process.env) {
  if (env.PORT !== undefined && String(env.PORT).trim() !== '') {
    return parseValidPort(env.PORT);
  }
  return 3000;
}

/**
 * Interactively asks the user which port the app should listen on under PM2.
 */
export async function promptForPort({
  input = process.stdin,
  output = process.stdout,
  defaultPort = 3000,
} = {}) {
  const rl = readline.createInterface({ input, output });
  try {
    while (true) {
      let answer;
      try {
        answer = await rl.question(`Qual a porta para iniciar o Trilho a 2 com PM2? [${defaultPort}]: `);
      } catch {
        throw new Error('Entrada interrompida. Indica a porta com --port <numero> (ex.: npm run pm2:start -- --port 4000).');
      }

      const trimmed = answer.trim();
      if (trimmed === '') {
        return defaultPort;
      }

      try {
        return parseValidPort(trimmed);
      } catch (err) {
        output.write(`${err.message}\n`);
        if (!input.isTTY) {
          throw err;
        }
      }
    }
  } finally {
    rl.close();
  }
}

/**
 * Builds the PM2 command specification for the chosen port.
 */
export function buildPm2Invocation(port) {
  const validPort = parseValidPort(port);
  return {
    command: 'pm2',
    args: ['start', 'ecosystem.config.cjs', '--update-env'],
    port: validPort,
  };
}

function printHelp() {
  console.log(`Uso: npm run pm2:start [-- opções]

Opções:
  -p, --port <numero>   Define a porta sem perguntar no terminal (1-65535)
      --no-build        Não corre "npm run build" mesmo se dist/ estiver em falta
      --dry-run         Mostra o comando PM2 e a porta escolhida sem iniciar
  -h, --help            Mostra esta ajuda

Exemplos:
  npm run pm2:start
  npm run pm2:start -- --port 4000
  PORT=4000 pm2 start ecosystem.config.cjs --update-env`);
}

async function runCli() {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const defaultPort = resolveDefaultPromptPort(process.env);
  const chosenPort = args.port ?? (await promptForPort({ defaultPort }));
  const invocation = buildPm2Invocation(chosenPort);

  if (args.dryRun) {
    console.log(
      `[Trilho a 2] Dry-run: PORT=${invocation.port} ${invocation.command} ${invocation.args.join(' ')}`
    );
    return;
  }

  const useShell = process.platform === 'win32';
  const distIndex = path.join(ROOT_DIR, 'dist', 'index.html');
  if (!args.noBuild && !fs.existsSync(distIndex)) {
    console.log('[Trilho a 2] Build de produção (dist/) em falta — a executar "npm run build"...');
    const buildRes = spawnSync('npm', ['run', 'build'], {
      cwd: ROOT_DIR,
      stdio: 'inherit',
      shell: useShell,
    });
    if (buildRes.status !== 0) {
      process.exit(buildRes.status || 1);
    }
  }

  console.log(`[Trilho a 2] A iniciar PM2 na porta ${invocation.port}...`);
  const pm2Res = spawnSync(invocation.command, invocation.args, {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      PORT: String(invocation.port),
    },
    stdio: 'inherit',
    shell: useShell,
  });

  if (pm2Res.error && pm2Res.error.code === 'ENOENT') {
    console.error('[Trilho a 2] Erro: PM2 não está instalado. Instala com: npm install -g pm2');
    process.exit(1);
  }
  if (pm2Res.status !== 0) {
    if (pm2Res.status === 9009 || pm2Res.status === 127) {
      console.error('[Trilho a 2] Verifica se o PM2 está instalado globalmente: npm install -g pm2');
    }
    process.exit(pm2Res.status || 1);
  }

  console.log(`[Trilho a 2] PM2 ativo na porta ${invocation.port} (http://localhost:${invocation.port}).`);
  console.log('[Trilho a 2] Executa "pm2 save" se quiseres guardar esta configuração para arranques futuros.');
  if (invocation.port !== 3000) {
    console.log(
      `[Trilho a 2] Nota Nginx: como escolheste a porta ${invocation.port}, atualiza "proxy_pass http://127.0.0.1:${invocation.port};" em /etc/nginx/sites-available/trilho-a-2.`
    );
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  runCli().catch((err) => {
    console.error(`[Trilho a 2] ${err.message}`);
    process.exit(1);
  });
}
