import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
const passwordSchema=z.object({password:z.string().min(1).max(256)});
export const beginPanelLogin=createServerFn({method:'POST'}).inputValidator(passwordSchema).handler(async ({data})=>{
  const {publicAuthClient,allowAttempt,writePending,clearPending,digest}=await import('./login.server');
  clearPending();
  const email=process.env['GEVGA_ADMIN_EMAIL'];
  const second=process.env['GEVGA_SECOND_PASSWORD'];
  if(!email || !second) throw new Error('O acesso ainda não foi configurado.');
  await allowAttempt('first');
  const client=publicAuthClient();
  const {data:result,error}=await client.auth.signInWithPassword({email,password:data.password});
  if(error || !result.session || !result.user) throw new Error('Senha inválida ou conta ainda não cadastrada.');
  await writePending({access_token:result.session.access_token,refresh_token:result.session.refresh_token,userId:result.user.id,expiresAt:Date.now()+300000,firstDigest:Array.from(await digest(data.password)).join(',')});
  return {next:'second' as const};
});
export const finishPanelLogin=createServerFn({method:'POST'}).inputValidator(passwordSchema).handler(async ({data})=>{
  const {readPending,clearPending,publicAuthClient,allowAttempt,matchesSecret,digest}=await import('./login.server');
  const pending=await readPending(); clearPending();
  if(!pending) throw new Error('A primeira etapa expirou. Digite a primeira senha novamente.');
  await allowAttempt('second');
  const second=process.env['GEVGA_SECOND_PASSWORD'];
  if(!second || !(await matchesSecret(data.password,second))) throw new Error('Segunda senha inválida. Recomece o acesso.');
  if(Array.from(await digest(data.password)).join(',')===pending.firstDigest) throw new Error('As duas senhas devem ser diferentes.');
  const client=publicAuthClient();
  const {data:identity,error}=await client.auth.getUser(pending.access_token);
  const {data:claims,error:claimsError}=await client.auth.getClaims(pending.access_token);
  const sessionId=claims?.claims['session_id'];
  if(error || claimsError || identity.user?.id!==pending.userId || typeof sessionId!=='string') throw new Error('O acesso expirou. Recomece.');
  // Elevated access only after both credentials have been validated: this issues a server-only session approval.
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {error:approvalError}=await supabaseAdmin.from('panel_sessions').upsert({session_id:sessionId,user_id:pending.userId,expires_at:new Date(Date.now()+12*60*60*1000).toISOString()});
  if(approvalError) throw new Error('Não foi possível autorizar o acesso.');
  return {access_token:pending.access_token,refresh_token:pending.refresh_token};
});
export const revokePanelSession=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async ({context})=>{
  const sessionId=context.claims['session_id'];
  if(typeof sessionId==='string') {
    const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
    const {error}=await supabaseAdmin.from('panel_sessions').delete().eq('session_id',sessionId).eq('user_id',context.userId);
    if(error) throw new Error('Não foi possível encerrar o acesso.');
  }
  return {ok:true};
});