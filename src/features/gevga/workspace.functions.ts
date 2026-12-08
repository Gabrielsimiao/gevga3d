import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database, Json } from '@/integrations/supabase/types';
import { WORKSPACE_TABLES, emptySnapshot, type DbRow } from './persistence';
import { z } from 'zod';

export const loadWorkspace = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async ({context}) => {
  const {data: verified,error: verifyError} = await context.supabase.rpc('panel_session_verified');
  if (verifyError || !verified) throw new Error('Valide as duas senhas para acessar o painel.');
  const rows = emptySnapshot();
  await Promise.all(WORKSPACE_TABLES.map(async table => {
    let offset = 0;
    while (true) {
      const {data,error} = await context.supabase.from(table).select('*').eq('user_id',context.userId).order('id').range(offset,offset+499);
      if (error) throw new Error('Não foi possível carregar seus dados.');
      rows[table].push(...data as unknown as DbRow[]);
      if (data.length < 500) break;
      offset += 500;
    }
  }));
  return {rows,revision:Number(rows.business_settings[0]?.['revision'] ?? 0),userId:context.userId};
});
const changesSchema = z.object({revision:z.number().int().nonnegative(),changes:z.partialRecord(z.enum(WORKSPACE_TABLES),z.object({upsert:z.array(z.record(z.string(),z.json())).max(2000),delete:z.array(z.string()).max(2000)}))});
export const saveWorkspace = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(changesSchema).handler(async ({data,context}) => {
  const {data:revision,error} = await context.supabase.rpc('apply_workspace_changes',{changes:data.changes as Json,expected_revision:data.revision});
  if (error) throw new Error(error.message.includes('CONFLICT') ? 'Os dados mudaram em outra aba. Recarregue antes de continuar.' : 'Não foi possível salvar. Suas alterações foram desfeitas.');
  return {revision};
});
export const loadStorefront = createServerFn({method:'GET'}).handler(async () => {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('A loja está indisponível no momento.');
  const client = createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
    headers.set('apikey',key); return fetch(input,{...init,headers});
  }}});
  const products: DbRow[] = [];
  let offset=0;
  while(true) {
    const {data,error}=await client.from('storefront_products').select('*').order('id').range(offset,offset+499);
    if(error) throw new Error('Não foi possível carregar a vitrine.');
    products.push(...data as unknown as DbRow[]);
    if(data.length<500) break; offset+=500;
  }
  const {data:settings,error}=await client.from('storefront_settings').select('*').limit(1).maybeSingle();
  if(error) throw new Error('Não foi possível carregar a aparência da loja.');
  return {products,settings:settings as unknown as DbRow|null};
});

export const canUploadPublicImage=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async ({context})=>{
  const {data:verified,error}=await context.supabase.rpc('panel_session_verified');
  if(error || !verified) throw new Error('Valide as duas senhas antes de enviar fotos.');
  // Bucket configuration is privileged; the caller has already passed the panel approval check.
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data:bucket,error:bucketError}=await supabaseAdmin.storage.getBucket('product-images');
  if(bucketError || !bucket?.public) throw new Error('O envio de fotos aguarda a liberação do bucket público product-images.');
  return {userId:context.userId};
});