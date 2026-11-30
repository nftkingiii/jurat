import { describe, expect, it } from 'vitest';
import { checkProof } from './check';

// Run with LIVE=1 (network: NEAR archival RPC, OutLayer API, Intel collateral).
// Live: our first mainnet run (spike enclave, no challenge). Every attestation
// check must pass, and the proof as a whole must fail because it carries no
// Jurat challenge.
describe('checkProof against mainnet', () => {
  it('verifies the attestation of tx 9pJpnKEx and refuses it as a Jurat proof', async () => {
    const p = await checkProof('9pJpnKExPT7bn6HCrdWG9u3z21d1dFudMRNGdrmHih4J', 'juratapp.near');
    const by = Object.fromEntries(p.checks.map((c) => [c.id, c]));
    for (const id of ['tx', 'ran', 'code', 'attestation', 'intel', 'quote-type', 'debug', 'build', 'binding', 'input', 'output', 'wasm']) {
      expect(by[id]?.ok, `${id}: ${by[id]?.detail}`).toBe(true);
    }
    expect(by['challenge-format'].ok).toBe(false);
    expect(p.verdict).toBe('confirmed');
    expect(p.ok).toBe(false);
  }, 60_000);

  // Statement 0 on juratapp.near: a contract challenge answered inside OutLayer
  // with enclave-v0.2.0 by a throwaway holder. A valid proof whose verdict is
  // not_confirmed.
  it('verifies statement 0 on juratapp.near as a valid proof', async () => {
    const p = await checkProof('6FP7PqojHNGzLmJDm3KfAmBiohjAEC2y1hwsKpefQypM', 'juratapp.near');
    const failed = p.checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`);
    expect(failed).toEqual([]);
    for (const id of ['contract-code', 'contract-call', 'statement', 'challenge-echo', 'in-time', 'binding', 'output']) {
      expect(p.checks.some((c) => c.id === id && c.ok), id).toBe(true);
    }
    expect(p.contract).toBe('juratapp.near');
    expect(p.verdict).toBe('not_confirmed');
    expect(p.challenge?.text).toBe('jurat:juratapp.near:0:9621de585f01fbb0');
    expect(p.ok).toBe(true);
  }, 90_000);

  // The Confirmed proof of a funded balance (challenge 2). juratapp.near was deleted on 2026-11-27 and its name
  // re-registered by someone else, so this only passes if the contract is read as it stood when it recorded the proof.
  it('still verifies the Confirmed proof after the contract was deleted', async () => {
    const p = await checkProof('EPSQKGKGiudsv77ZeehCo75Cz1FUSRX27sjHCi9tLnJw', 'juratapp.near');
    const failed = p.checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`);
    expect(failed).toEqual([]);
    expect(p.checks.find((c) => c.id === 'contract-code')?.detail).toContain('7AEdAAvC9nc856UEijAgfUzabJMdWtCSNhSSoFXExYEw');
    expect(p.verdict).toBe('confirmed');
    expect(p.ok).toBe(true);
  }, 90_000);
});
