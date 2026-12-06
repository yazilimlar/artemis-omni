import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Guard for the static, client-side-encrypted pages (GO-W gate pattern, used by
// /gowdf/bidradar and the pending-contracts boards). The repo and the custom
// domain are public, so the only thing between a reader and the content is the
// ciphertext. These checks run on the public file alone: no password, no
// decryption. They hold the envelope to the shape the PRs describe and keep
// plaintext project data out of the readable shell.

type Payload = { v: number; iter: number; salt: string; iv: string; ct: string };

const PAYLOAD_RE = /<script type="application\/json" id="payload">([\s\S]*?)<\/script>/;

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const gated = walk('public').filter((f) => PAYLOAD_RE.test(fs.readFileSync(f, 'utf8')));
const b64len = (s: string) => Buffer.from(s, 'base64').length;

function parse(file: string) {
  const html = fs.readFileSync(file, 'utf8');
  const m = html.match(PAYLOAD_RE)!;
  const payload = JSON.parse(m[1]) as Payload;
  const shell = html.replace(m[0], '');
  return { html, payload, shell };
}

describe('client-side encrypted gate pages', () => {
  it('finds the BidRadar gate among the gated pages', () => {
    expect(gated).toContain(path.join('public', 'gowdf', 'bidradar', 'index.html'));
  });

  it.each(gated)('%s carries a well-formed AES-GCM / PBKDF2 envelope', (file) => {
    const { payload, shell } = parse(file);
    expect(payload.v).toBe(1);
    expect(payload.iter).toBeGreaterThanOrEqual(310000);
    expect(b64len(payload.salt)).toBe(16);
    expect(b64len(payload.iv)).toBe(12);
    // ciphertext plus the 16-byte GCM tag
    expect(b64len(payload.ct)).toBeGreaterThan(16);
    expect(shell).toContain("name:'PBKDF2'");
    expect(shell).toContain("hash:'SHA-256'");
    expect(shell).toContain("name:'AES-GCM'");
    expect(shell).toMatch(/<meta name="robots" content="noindex,nofollow">/);
  });

  it('never reuses a salt or an IV across gated pages', () => {
    const salts = gated.map((f) => parse(f).payload.salt);
    const ivs = gated.map((f) => parse(f).payload.iv);
    expect(new Set(salts).size).toBe(salts.length);
    expect(new Set(ivs).size).toBe(ivs.length);
  });

  // The generic "Restricted" gate screen must not leak what sits behind it.
  const restricted = gated.filter((f) => /<title>Restricted<\/title>/.test(fs.readFileSync(f, 'utf8')));

  it('leak-checks a non-empty set of Restricted gate screens, BidRadar included', () => {
    // Guard against a vacuous pass: if no page matched the Restricted title,
    // it.each(restricted) below would register zero tests and pass silently.
    expect(restricted.length).toBeGreaterThan(0);
    expect(restricted).toContain(path.join('public', 'gowdf', 'bidradar', 'index.html'));
  });

  it.each(restricted)('%s keeps project data out of the readable shell', (file) => {
    const { shell } = parse(file);
    expect(shell.length).toBeLessThan(8000);
    const leaks = shell.match(
      /\$\s?\d[\d,.]*|\bEPIN\b|\b\d{5}[A-Z]\d{4}\b|\bC547B\b|\bPASSPort\b|\bWDF\b|\bpursuit/gi,
    );
    expect(leaks).toBeNull();
  });
});
