#!/usr/bin/env node
// Reads the highest build number the stores already have, so a release never
// reuses one. Read-only: the Play edit it opens is always deleted, never committed.
// No npm dependencies: Node's crypto and global fetch only.
//
//   node store-build-number.mjs ios <bundle-id>       needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH
//   node store-build-number.mjs android <package>     needs PLAY_SERVICE_ACCOUNT_JSON
//
// Prints on stdout:
//   BUILD=<highest CFBundleVersion / versionCode, 0 if none>
//   VERSION=<highest version X.Y.Z, empty if none>
// Errors go to stderr with a non-zero exit. Tokens and key material are never printed.

import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [mode, appId] = process.argv.slice(2);

class Failure extends Error {}

// Throws, so `finally` blocks (deleting the Play edit) still run.
function fail(message) {
  throw new Failure(message);
}

function env(name) {
  const value = process.env[name];
  if (!value) fail(`${name} is not set`);
  return value;
}

const b64url = (input) => Buffer.from(input).toString('base64url');

function jwt(header, claims, key, algorithm, dsaEncoding) {
  const input = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  const signature = sign(algorithm, Buffer.from(input), dsaEncoding ? { key, dsaEncoding } : key);
  return `${input}.${signature.toString('base64url')}`;
}

// Parses X.Y.Z (ignores anything after it); null if the string has none.
function parseSemver(text) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(text ?? '');
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function compareSemver(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function highestVersion(strings) {
  let best = null;
  for (const s of strings) {
    const v = parseSemver(s);
    if (v && (!best || compareSemver(v, best) > 0)) best = v;
  }
  return best ? best.join('.') : '';
}

async function request(url, options, what) {
  let res;
  try {
    res = await fetch(url, options);
  } catch (error) {
    fail(`${what}: ${error.cause?.code ?? error.message}`);
  }
  if (!res.ok) {
    const body = (await res.text()).slice(0, 500);
    fail(`${what}: HTTP ${res.status} ${body}`);
  }
  return res.status === 204 ? null : res.json();
}

// --- App Store Connect --------------------------------------------------------

async function ios(bundleId) {
  const keyId = env('ASC_KEY_ID');
  const issuer = env('ASC_ISSUER_ID');
  let key;
  try {
    key = createPrivateKey(readFileSync(env('ASC_KEY_PATH'), 'utf8'));
  } catch (error) {
    fail(`cannot read the App Store Connect key at ASC_KEY_PATH: ${error.code ?? 'invalid key'}`);
  }
  const now = Math.floor(Date.now() / 1000);
  const token = jwt(
    { alg: 'ES256', kid: keyId, typ: 'JWT' },
    { iss: issuer, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' },
    key,
    'sha256',
    'ieee-p1363',
  );
  const headers = { Authorization: `Bearer ${token}` };
  const base = 'https://api.appstoreconnect.apple.com';

  const apps = await request(
    `${base}/v1/apps?filter[bundleId]=${encodeURIComponent(bundleId)}&fields[apps]=bundleId`,
    { headers },
    'App Store Connect apps lookup',
  );
  const app = apps.data.find((a) => a.attributes?.bundleId === bundleId);
  if (!app) fail(`no App Store Connect app with bundle id ${bundleId}`);

  async function all(path, what) {
    const items = [];
    let url = `${base}${path}`;
    while (url) {
      const page = await request(url, { headers }, what);
      items.push(...page.data);
      url = page.links?.next;
    }
    return items;
  }

  const builds = await all(
    `/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&fields[builds]=version&limit=200`,
    'App Store Connect builds',
  );
  const preReleases = await all(
    `/v1/preReleaseVersions?filter[app]=${app.id}&fields[preReleaseVersions]=version&limit=200`,
    'App Store Connect pre-release versions',
  );

  let build = 0;
  for (const b of builds) {
    const n = Number.parseInt(b.attributes?.version ?? '', 10);
    if (Number.isFinite(n) && n > build) build = n;
  }
  return { build, version: highestVersion(preReleases.map((p) => p.attributes?.version)) };
}

// --- Google Play --------------------------------------------------------------

async function android(packageName) {
  let account;
  try {
    account = JSON.parse(readFileSync(env('PLAY_SERVICE_ACCOUNT_JSON'), 'utf8'));
  } catch (error) {
    fail(`cannot read the service account JSON at PLAY_SERVICE_ACCOUNT_JSON: ${error.code ?? 'invalid JSON'}`);
  }
  if (!account.client_email || !account.private_key) fail('service account JSON has no client_email/private_key');
  const tokenUri = account.token_uri || 'https://oauth2.googleapis.com/token';
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt(
    { alg: 'RS256', typ: 'JWT' },
    {
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: tokenUri,
      iat: now,
      exp: now + 10 * 60,
    },
    createPrivateKey(account.private_key),
    'sha256',
  );
  const oauth = await request(
    tokenUri,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    },
    'Google OAuth token',
  );
  const headers = { Authorization: `Bearer ${oauth.access_token}` };
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}`;

  const edit = await request(`${base}/edits`, { method: 'POST', headers }, 'Play edits.insert');
  let result;
  try {
    const tracks = await request(`${base}/edits/${edit.id}/tracks`, { headers }, 'Play tracks.list');
    let build = 0;
    let name = '';
    for (const track of tracks.tracks ?? []) {
      for (const release of track.releases ?? []) {
        for (const code of release.versionCodes ?? []) {
          const n = Number.parseInt(code, 10);
          if (n > build) {
            build = n;
            name = release.name ?? '';
          }
        }
      }
    }
    result = { build, version: highestVersion([name]) };
  } finally {
    try {
      await fetch(`${base}/edits/${edit.id}`, { method: 'DELETE', headers });
    } catch {
      process.stderr.write('store-build-number: warning: could not delete the Play edit (it expires on its own)\n');
    }
  }
  return result;
}

// --- main ---------------------------------------------------------------------

try {
  if (!appId || (mode !== 'ios' && mode !== 'android')) {
    fail('usage: store-build-number.mjs ios|android <bundle-id|package>');
  }
  const { build, version } = mode === 'ios' ? await ios(appId) : await android(appId);
  process.stdout.write(`BUILD=${build}\nVERSION=${version}\n`);
} catch (error) {
  // Unexpected errors print only their message: a stack could quote request data.
  const message = error instanceof Failure ? error.message : `unexpected error: ${error.message}`;
  process.stderr.write(`store-build-number: ${message}\n`);
  process.exitCode = 1;
}
