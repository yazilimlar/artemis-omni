import { describe, expect, it } from 'vitest';
import { checkPassphrase, decrypt, encrypt, passphraseShell, readPayload, rekey } from '../../scripts/gate-rekey.mjs';

// Synthetic fixture only: a made-up page and made-up passwords.
const OLD = '0000';
const NEW = 'synthetic test passphrase for fixtures';
const SHELL = `<!doctype html><html><head><title>Restricted</title><style>
input{width:190px;letter-spacing:.3em}
</style></head><body>
<form id="f"><input id="pw" type="password" inputmode="numeric" autocomplete="off" placeholder="••••" aria-label="Password"></form>
<p class="err" id="err"></p>
<script type="application/json" id="payload">PAYLOAD</script></body></html>`;

async function fixture(plain: string) {
  const P = await encrypt(plain, OLD, 1000);
  return SHELL.replace('PAYLOAD', JSON.stringify(P));
}

describe('gate re-key tool', () => {
  it('re-encrypts the same content under the new passphrase only', async () => {
    const plain = '<html><body>synthetic page</body></html>';
    const out = await rekey(await fixture(plain), OLD, NEW, 2000);
    const P = readPayload(out);
    expect(await decrypt(P, NEW)).toBe(plain);
    await expect(decrypt(P, OLD)).rejects.toThrow();
    expect(P.iter).toBe(2000);
    expect(Buffer.from(P.salt, 'base64')).toHaveLength(16);
    expect(Buffer.from(P.iv, 'base64')).toHaveLength(12);
  });

  it('switches the PIN box to a passphrase box and announces errors', async () => {
    const out = await rekey(await fixture('x'), OLD, NEW, 1000);
    expect(out).not.toContain('inputmode="numeric"');
    expect(out).toContain('placeholder="Passphrase"');
    expect(out).toContain('aria-live="polite"');
    expect(passphraseShell(out)).toBe(out);
  });

  it('refuses a wrong current password and weak passphrases', async () => {
    const html = await fixture('x');
    await expect(rekey(html, '9999', NEW, 1000)).rejects.toThrow();
    await expect(rekey(html, OLD, 'short', 1000)).rejects.toThrow(/at least/);
    expect(checkPassphrase('12345678901234567890123')).toMatch(/Digits/);
    expect(checkPassphrase('aaaaaaaaaaaaaaaaaaaaaaaa')).toMatch(/repetitive/);
    expect(checkPassphrase(NEW)).toBeNull();
  });

  it('defaults to at least 600,000 PBKDF2 iterations', async () => {
    const { ITERATIONS } = await import('../../scripts/gate-rekey.mjs');
    expect(ITERATIONS).toBeGreaterThanOrEqual(600000);
  });
});
