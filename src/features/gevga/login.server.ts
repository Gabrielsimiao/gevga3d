import { createClient } from '@supabase/supabase-js';
import { getCookie, setCookie, deleteCookie, getRequestHeader } from '@tanstack/react-start/server';
import type { Database } from '@/integrations/supabase/types';
const COOKIE='gevga-first-step';
export interface PendingLogin { expiresAt:number; firstDigest:string }
export async function digest(value:string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
}
export async function matchesSecret(value:string,expected:string) {
  const a=await digest(value), b=await digest(expected); let diff=0;
  for(let i=0;i<a.length;i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff===0;
}
export function loginCredentials() {
  const first=process.env['GEVGA_FIRST_PASSWORD'],second=process.env['GEVGA_SECOND_PASSWORD'];
  if(!first || !second || first.length<8 || second.length<8) throw new Error('Configure as duas senhas com pelo menos 8 caracteres no formulário seguro.');
  if(first===second) throw new Error('As duas senhas devem ser diferentes. Atualize uma delas no formulário seguro.');
  return {first,second};
}
export async function validateFirstCredential(password:string) {
  const {first}=loginCredentials();
  if(!(await matchesSecret(password,first))) throw new Error('Primeira senha inválida.');
  return Array.from(await digest(first)).join(',');
}
export async function validateSecondCredential(password:string,pending:PendingLogin) {
  const {first,second}=loginCredentials();
  if(pending.expiresAt<=Date.now() || pending.firstDigest!==Array.from(await digest(first)).join(',')) throw new Error('A primeira etapa expirou. Digite a primeira senha novamente.');
  if(!(await matchesSecret(password,second))) throw new Error('Segunda senha inválida. Recomece o acesso.');
}
// Called only after both chosen credentials pass; this private Auth identity keeps owner RLS intact.
export async function openOwnerSession() {
  const url=process.env['SUPABASE_URL'],password=process.env['GEVGA_OWNER_AUTH_PASSWORD'];
  if(!url || !password) throw new Error('O acesso ainda não foi configurado.');
  const project=new URL(url).hostname.split('.')[0];
  if(!project) throw new Error('O acesso ainda não foi configurado.');
  const email=`panel-owner+${project}@gevga.invalid`;
  const client=publicAuthClient();
  let result=await client.auth.signInWithPassword({email,password});
  if(result.error || !result.data.session) {
    const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
    let existingId:string|undefined;
    for(let page=1; ;page++) {
      const {data,error}=await supabaseAdmin.auth.admin.listUsers({page,perPage:1000});
      if(error) throw new Error('Não foi possível preparar o acesso ao painel.');
      existingId=data.users.find(user=>user.email===email)?.id;
      if(existingId || data.users.length<1000) break;
    }
    if(existingId) {
      const {error}=await supabaseAdmin.auth.admin.updateUserById(existingId,{password,email_confirm:true});
      if(error) throw new Error('Não foi possível preparar o acesso ao painel.');
    } else {
      // A concurrent first login may create it first; retry sign-in either way.
      await supabaseAdmin.auth.admin.createUser({email,password,email_confirm:true});
    }
    result=await client.auth.signInWithPassword({email,password});
  }
  if(result.error || !result.data.session || !result.data.user) throw new Error('Não foi possível abrir o painel. Tente novamente.');
  return {client,session:result.data.session,userId:result.data.user.id};
}
export async function sealKey() {
  const secret=process.env['GEVGA_LOGIN_SEAL'];
  if(!secret) throw new Error('O acesso ainda não foi configurado.');
  return crypto.subtle.importKey('raw',await digest(secret),'AES-GCM',false,['encrypt','decrypt']);
}
export function publicAuthClient() {
  const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
  if(!url || !key) throw new Error('O acesso ainda não foi configurado.');
  return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
    const h=new Headers(init?.headers); if(key.startsWith('sb_') && h.get('Authorization')===`Bearer ${key}`) h.delete('Authorization'); h.set('apikey',key); return fetch(input,{...init,headers:h});
  }}});
}
export async function writePending(data:PendingLogin) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await sealKey(),new TextEncoder().encode(JSON.stringify(data))));
  const combined=new Uint8Array(iv.length+encrypted.length); combined.set(iv);combined.set(encrypted,12);
  setCookie(COOKIE,btoa(String.fromCharCode(...combined)),{httpOnly:true,secure:!getRequestHeader('host')?.startsWith('localhost'),sameSite:'strict',path:'/',maxAge:300});
}
export function clearPending() { deleteCookie(COOKIE,{path:'/'}); }
export async function readPending():Promise<PendingLogin|null> {
  const value=getCookie(COOKIE); if(!value) return null;
  try {
    const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));
    const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await sealKey(),bytes.slice(12));
    const data=JSON.parse(new TextDecoder().decode(decrypted)) as PendingLogin;
    if(typeof data.firstDigest!=='string' || typeof data.expiresAt!=='number' || data.expiresAt<=Date.now()) return null;
    return data;
  } catch { return null; }
}
export async function allowAttempt(stage:string) {
  const project=process.env['SUPABASE_URL'];
  const ip=getRequestHeader('cf-connecting-ip') ?? 'shared';
  const hashed=Array.from(await digest(`${stage}:${project ?? ''}:${ip}`),b=>b.toString(16).padStart(2,'0')).join('');
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data,error}=await supabaseAdmin.rpc('consume_panel_attempt',{attempt_bucket:hashed});
  if(error || !data) throw new Error('Muitas tentativas. Aguarde 15 minutos e tente novamente.');
}