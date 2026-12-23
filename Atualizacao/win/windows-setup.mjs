import { createHash, randomBytes } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { driveScope, googleDriveEmail } from './drive.mjs';
import { exchangeGoogleCode, googleAuthorizationUrl, tokenEncryptionConfigured } from './integrations.mjs';

const callbackPath = '/api/integrations/google/callback';
const expired = 'A autorização expirou. Clique em Adicione sua conta Google novamente.';

async function saveConfiguration(path, config, key) {
  const saved = await readFile(path, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  const changes = {
    GOOGLE_OAUTH_CLIENT_ID: config.clientId,
    GOOGLE_OAUTH_CLIENT_SECRET: config.clientSecret,
    GOOGLE_OAUTH_REDIRECT_URI: config.redirectUri,
    BANCADA_TOKEN_ENCRYPTION_KEY: key
  };
  const edited = saved.split(/\r?\n/).filter(line => !Object.hasOwn(changes, line.match(/^\s*(?:export\s+)?(\w+)\s*=/)?.[1]));
  edited.push(...Object.entries(changes).map(([name, value]) => name + '=' + JSON.stringify(value)));
  const temp = path + '.' + randomBytes(12).toString('hex') + '.tmp';
  await writeFile(temp, edited.join('\n') + '\n', { flag: 'wx', mode: 0o600 });
  await rename(temp, path);
}

export function windowsSetup({ token, envFile, port, initialized, connected, prepareDrive, finish, validateAdministrator, json, html, readJson }) {
  const loopback = 'http://127.0.0.1:' + port + callbackPath;
  let config = {
    clientId: process.env.GOOGLE_OAUTH_CLIENT_ID,
    clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_OAUTH_REDIRECT_URI || loopback
  };
  let attempt;
  let account;
  let error = '';
  let saving = false;
  let finished = false;
  let verifying = false;

  async function callback(req, res, url) {
    if (!attempt || url.searchParams.get('state') !== attempt.state) {
      return html(res, 400, 'Autorização inválida. Volte ao instalador.');
    }
    const { verifier, expires } = attempt;
    const pending = attempt;
    attempt = null;
    try {
      if (Date.now() > expires) throw new Error(expired);
      if (url.searchParams.has('error') || !url.searchParams.get('code')) throw new Error('A autorização foi cancelada.');
      verifying = true;
      const credentials = await exchangeGoogleCode({ ...config, verifier, code: url.searchParams.get('code') });
      if (!credentials.refresh_token || !credentials.scope?.split(' ').includes(driveScope)) {
        throw new Error('Autorize o acesso offline ao Google Drive.');
      }
      const email = await googleDriveEmail(credentials.access_token);
      if (pending !== exchanging) return html(res, 409, 'Já existe outra autorização em andamento. Volte ao instalador.');
      account = { email, accessToken: credentials.access_token, refreshToken: credentials.refresh_token };
      return html(res, 200, 'Google Drive conectado. Volte à janela do instalador para continuar.');
    } catch (failure) {
      if (pending === exchanging) error = failure.message;
      return html(res, 400, 'A conexão com o Google Drive falhou. Volte à janela do instalador.');
    } finally { if (pending === exchanging) verifying = false; }
  }
  let exchanging;

  return async function route(req, res) {
    const url = new URL(req.url, loopback);
    if (req.method === 'GET' && url.pathname === callbackPath) return callback(req, res, url);
    if (req.headers['x-bancada-setup'] !== token) return json(res, { error: 'Rota indisponível.' }, 404);
    if (url.pathname === '/api/install/status' && req.method === 'GET') {
      if (attempt && Date.now() > attempt.expires) {
        attempt = null;
        error = expired;
      }
      return json(res, { initialized: initialized(), connected: finished || connected(), configured: !!(config.clientId && config.clientSecret), email: account?.email || '', verifying, error });
    }
    if (finished && req.method === 'POST' && url.pathname === '/api/install/finish') return json(res, { ok: true });
    if (finished || connected() || saving || req.method !== 'POST') return json(res, { error: 'Configuração indisponível.' }, 409);
    const body = await readJson(req);
    if (finished || connected() || saving) return json(res, { error: 'Configuração indisponível.' }, 409);
    if (url.pathname === '/api/install/google') {
      if (body.client) {
        const client = body.client.installed;
        if (!/^[a-z0-9-]+\.apps\.googleusercontent\.com$/i.test(client?.client_id || '') ||
            !/^[a-z0-9_-]+$/i.test(client?.client_secret || '')) {
          return json(res, { error: 'Selecione o JSON de um cliente OAuth do tipo App para computador.' }, 400);
        }
        config = { clientId: client.client_id, clientSecret: client.client_secret, redirectUri: loopback };
      }
      if (!config.clientId || !config.clientSecret) return json(res, { error: 'A configuração OAuth do Google está ausente.' }, 400);
      error = '';
      account = null;
      verifying = false;
      const verifier = randomBytes(32).toString('base64url');
      const state = randomBytes(32).toString('base64url');
      attempt = exchanging = { verifier, state, expires: Date.now() + 10 * 60_000 };
      const challenge = createHash('sha256').update(verifier).digest('base64url');
      return json(res, { url: googleAuthorizationUrl({ ...config, state, challenge, scope: driveScope, prompt: 'select_account consent' }) });
    }
    if (url.pathname === '/api/install/finish') {
      if (!account) return json(res, { error: 'Conecte uma conta Google primeiro.' }, 400);
      const existing = initialized();
      validateAdministrator(body, existing);
      saving = true;
      try {
        const key = tokenEncryptionConfigured() ? process.env.BANCADA_TOKEN_ENCRYPTION_KEY : randomBytes(32).toString('base64');
        let plan;
        try {
          plan = await prepareDrive(account.accessToken);
        } catch (failure) {
          return json(res, { error: 'Não foi possível verificar a base no Google Drive. ' + failure.message }, 502);
        }
        await saveConfiguration(envFile, config, key);
        finish(body, account, key, existing, plan);
        finished = true;
        return json(res, { ok: true });
      } finally { saving = false; }
    }
    return json(res, { error: 'Rota indisponível.' }, 404);
  };
}
