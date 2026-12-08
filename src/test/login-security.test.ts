// @vitest-environment node
import { describe,expect,it } from 'vitest';
import { matchesSecret } from '@/features/gevga/login.server';
describe('Second fixed-password validation',()=>{
  it('accepts the exact configured second credential',async()=>{
    expect(await matchesSecret('test-second-credential','test-second-credential')).toBe(true);
  });
  it('rejects an incorrect second credential',async()=>{
    expect(await matchesSecret('wrong','test-second-credential')).toBe(false);
  });
});