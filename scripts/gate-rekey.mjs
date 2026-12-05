#!/usr/bin/env node
// Re-key a GO-W gated page: decrypt its payload with the current password,
// re-encrypt it under a new long passphrase (fresh salt and IV, more PBKDF2
// iterations) and switch the gate's input from a numeric PIN to a passphrase.
//
// Usage (run it yourself, in a terminal; nothing is echoed or saved):
//   node scripts/gate-rekey.mjs public/gowdf/bidradar/index.html
//
// It asks for the current password, then the new passphrase twice. The page's
// content is not changed, only its envelope and the input box.

import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import readline from 'node:readline';

const subtle = webcrypto.subtle;
export const MIN_PASSPHRASE = 20;
export const ITERATIONS = 600000;
const PAYLOAD_RE = /(<script type="application\/json" id="payload">)([\s\S]*?)(<\/script>)/;

const b64 = (u8) => Buffer.from(u8).toString('base64');
const unb64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));

async function key(pass, salt, iter, usage) {
  const base = await subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, [usage]);
}

export function readPayload(html) {
  const m = html.match(PAYLOAD_RE);
  if (!m) throw new Error('No GO-W payload found in this file.');
  return JSON.parse(m[2]);
}

export async function decrypt(P, pass) {
  const k = await key(pass, unb64(P.salt), P.iter, 'decrypt');
  const pt = await subtle.decrypt({ name: 'AES-GCM', iv: unb64(P.iv) }, k, unb64(P.ct));
  return new TextDecoder().decode(pt);
}

export async function encrypt(plain, pass, iter = ITERATIONS) {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const k = await key(pass, salt, iter, 'encrypt');
  const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(plain)));
  return { v: 1, iter, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
}

export function checkPassphrase(pass) {
  if (typeof pass !== 'string' || pass.length < MIN_PASSPHRASE)
    return `Use at least ${MIN_PASSPHRASE} characters (four or five unrelated words works well).`;
  if (/^\d+$/.test(pass)) return 'Digits only is too easy to guess; use words.';
  if (new Set(pass).size < 8) return 'Too repetitive; use more varied characters.';
  return null;
}

// Swap the numeric PIN box for a passphrase box. Idempotent.
export function passphraseShell(html) {
  return html
    .replace(/<input id="pw"[^>]*>/,
      '<input id="pw" type="password" autocomplete="off" placeholder="Passphrase" aria-label="Passphrase">')
    .replace('<p class="err" id="err"></p>', '<p class="err" id="err" role="status" aria-live="polite"></p>')
    .replace(/(<\/style>)/, (m) => html.includes('#pw{width:min(340px')
      ? m : '  #pw{width:min(340px,100%);letter-spacing:.04em;font-size:17px}\n' + m);
}

export async function rekey(html, oldPass, newPass, iter = ITERATIONS) {
  const problem = checkPassphrase(newPass);
  if (problem) throw new Error(problem);
  const plain = await decrypt(readPayload(html), oldPass);
  const P = await encrypt(plain, newPass, iter);
  const out = passphraseShell(html).replace(PAYLOAD_RE, (_, a, _b, c) => a + JSON.stringify(P) + c);
  if ((await decrypt(readPayload(out), newPass)) !== plain) throw new Error('Round-trip check failed; file not written.');
  return out;
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    process.stdout.write(question);
    rl._writeToOutput = () => {};
    rl.question('', (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
  });
}

async function main() {
  const file = process.argv[2];
  if (!file) { console.error('Usage: node scripts/gate-rekey.mjs <gated page .html>'); process.exit(2); }
  if (!process.stdin.isTTY) { console.error('Run this in an interactive terminal.'); process.exit(2); }
  const html = readFileSync(file, 'utf8');
  const oldPass = await askHidden('Current password: ');
  try { await decrypt(readPayload(html), oldPass); }
  catch { console.error('That password does not open this page. Nothing changed.'); process.exit(1); }
  let newPass;
  for (;;) {
    newPass = await askHidden(`New passphrase (${MIN_PASSPHRASE}+ characters): `);
    const problem = checkPassphrase(newPass);
    if (problem) { console.error(problem); continue; }
    if ((await askHidden('Repeat it: ')) !== newPass) { console.error('They did not match.'); continue; }
    break;
  }
  writeFileSync(file, await rekey(html, oldPass, newPass));
  console.log(`Re-keyed ${file}: fresh salt and IV, ${ITERATIONS.toLocaleString()} PBKDF2 iterations, passphrase box.`);
  console.log('Open it in a browser with the new passphrase before you commit it.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
