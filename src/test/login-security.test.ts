// @vitest-environment node
import { afterEach,describe,expect,it,vi } from 'vitest';
import { matchesSecret,validateFirstCredential,validateSecondCredential } from '@/features/gevga/login.server';
afterEach(()=>vi.unstubAllEnvs());
describe('Second fixed-password validation',()=>{
  it('accepts the exact configured second credential',async()=>{
    expect(await matchesSecret('test-second-credential','test-second-credential')).toBe(true);
  });
  it('rejects an incorrect second credential',async()=>{
    expect(await matchesSecret('wrong','test-second-credential')).toBe(false);
  });
});
describe('Owner-chosen password-only access',()=>{
  function configure() {
    vi.stubEnv('GEVGA_FIRST_PASSWORD','first-chosen-test');
    vi.stubEnv('GEVGA_SECOND_PASSWORD','second-chosen-test');
    vi.stubEnv('GEVGA_ADMIN_EMAIL','');
  }
  it('accepts the first chosen password without an email or account',async()=>{
    configure();
    expect(typeof await validateFirstCredential('first-chosen-test')).toBe('string');
  });
  it('rejects an incorrect first password',async()=>{
    configure();
    await expect(validateFirstCredential('incorrect')).rejects.toThrow('Primeira senha inválida');
  });
  it('accepts the second chosen password after first-step proof',async()=>{
    configure();
    const firstDigest=await validateFirstCredential('first-chosen-test');
    await expect(validateSecondCredential('second-chosen-test',{firstDigest,expiresAt:Date.now()+300000})).resolves.toBeUndefined();
  });
  it('does not accept the first password as the second password',async()=>{
    configure();
    const firstDigest=await validateFirstCredential('first-chosen-test');
    await expect(validateSecondCredential('first-chosen-test',{firstDigest,expiresAt:Date.now()+300000})).rejects.toThrow('Segunda senha inválida');
  });
  it('rejects identical configured passwords',async()=>{
    configure();vi.stubEnv('GEVGA_SECOND_PASSWORD','first-chosen-test');
    await expect(validateFirstCredential('first-chosen-test')).rejects.toThrow('As duas senhas devem ser diferentes');
  });
  it('requires a new first step after five minutes',async()=>{
    configure();
    const firstDigest=await validateFirstCredential('first-chosen-test');
    await expect(validateSecondCredential('second-chosen-test',{firstDigest,expiresAt:Date.now()-1})).rejects.toThrow('A primeira etapa expirou');
  });
  it('invalidates first-step proof when the first chosen password changes',async()=>{
    configure();
    const firstDigest=await validateFirstCredential('first-chosen-test');
    vi.stubEnv('GEVGA_FIRST_PASSWORD','updated-chosen-test');
    await expect(validateSecondCredential('second-chosen-test',{firstDigest,expiresAt:Date.now()+300000})).rejects.toThrow('A primeira etapa expirou');
  });
});