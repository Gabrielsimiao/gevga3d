import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
const passwordSchema=z.object({password:z.string().min(1).max(256)});
export const beginPanelLogin=createServerFn({method:'POST'}).inputValidator(passwordSchema).handler(async ({data})=>{
  const {allowAttempt,writePending,clearPending,validateFirstCredential}=await import('./login.server');
  clearPending();
  await allowAttempt('first');
  const firstDigest=await validateFirstCredential(data.password);
  await writePending({expiresAt:Date.now()+300000,firstDigest});
  return {next:'second' as const};
});
export const finishPanelLogin=createServerFn({method:'POST'}).inputValidator(passwordSchema).handler(async ({data})=>{
  const {readPending,clearPending,allowAttempt,validateSecondCredential,openOwnerSession}=await import('./login.server');
  const pending=await readPending(); clearPending();
  if(!pending) throw new Error('A primeira etapa expirou. Digite a primeira senha novamente.');
  await allowAttempt('second');
  await validateSecondCredential(data.password,pending);
  const {client,session,userId}=await openOwnerSession();
  const {data:identity,error}=await client.auth.getUser(session.access_token);
  const {data:claims,error:claimsError}=await client.auth.getClaims(session.access_token);
  const sessionId=claims?.claims['session_id'];
  if(error || claimsError || identity.user?.id!==userId || typeof sessionId!=='string') throw new Error('O acesso expirou. Recomece.');
  // Elevated access only after both credentials have been validated: this issues a server-only session approval.
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {error:approvalError}=await supabaseAdmin.from('panel_sessions').upsert({session_id:sessionId,user_id:userId,expires_at:new Date(Date.now()+12*60*60*1000).toISOString()});
  if(approvalError) throw new Error('Não foi possível autorizar o acesso.');
  return {access_token:session.access_token,refresh_token:session.refresh_token};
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