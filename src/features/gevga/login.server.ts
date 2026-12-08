import { createClient } from '@supabase/supabase-js';
import { getCookie, setCookie, deleteCookie, getRequestHeader } from '@tanstack/react-start/server';
import type { Database } from '@/integrations/supabase/types';
const COOKIE='gevga-first-step';
export interface PendingLogin { access_token:string; refresh_token:string; userId:string; expiresAt:number; firstDigest:string }
export async function digest(value:string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
}
export async function matchesSecret(value:string,expected:string) {
  const a=await digest(value), b=await digest(expected); let diff=0;
  for(let i=0;i<a.length;i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff===0;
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
    if(!data.access_token || !data.refresh_token || !data.userId || data.expiresAt<=Date.now()) return null;
    return data;
  } catch { return null; }
}
export async function allowAttempt(stage:string) {
  const email=process.env['GEVGA_ADMIN_EMAIL'];
  const ip=getRequestHeader('cf-connecting-ip') ?? 'shared';
  const hashed=Array.from(await digest(`${stage}:${email ?? ''}:${ip}`),b=>b.toString(16).padStart(2,'0')).join('');
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data,error}=await supabaseAdmin.rpc('consume_panel_attempt',{attempt_bucket:hashed});
  if(error || !data) throw new Error('Muitas tentativas. Aguarde 15 minutos e tente novamente.');
}