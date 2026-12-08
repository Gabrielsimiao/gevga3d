import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { LockKeyhole, ArrowRight, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { beginPanelLogin,finishPanelLogin } from './login.functions';
export function LoginScreen() {
  const [stage,setStage]=useState<'first'|'second'>('first');
  const [password,setPassword]=useState(''),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const begin=useServerFn(beginPanelLogin),finish=useServerFn(finishPanelLogin),navigate=useNavigate();
  async function submit(e:React.FormEvent) {
    e.preventDefault();setBusy(true);setError('');
    try {
      if(stage==='first') { await begin({data:{password}});setStage('second'); }
      else {
        const session=await finish({data:{password}});
        const {error:sessionError}=await supabase.auth.setSession(session);
        if(sessionError) throw new Error('Não foi possível abrir o painel.');
        await navigate({to:'/sistema-dashboard'});
      }
      setPassword('');setVisible(false);
    } catch(error) {setError(error instanceof Error?error.message:'Não foi possível entrar.');if(stage==='second') {setStage('first');setPassword('');}}
    finally {setBusy(false);}
  }
  return <main className="min-h-screen bg-background text-foreground flex flex-col px-6 py-8">
    <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground w-fit"><ArrowLeft className="size-4"/>Voltar à loja</Link>
    <section className="w-full max-w-sm m-auto py-16">
      <LockKeyhole className="size-8 text-primary mb-6"/>
      <h1 className="text-3xl font-semibold">GEVGA 3D</h1>
      <h2 className="text-lg mt-2">{stage==='first'?'Acesso ao painel':'Segunda verificação'}</h2>
      <div className="flex gap-2 mt-6 mb-8" aria-label={stage==='first'?'Etapa 1 de 2':'Etapa 2 de 2'}><span className="h-1 flex-1 bg-primary"/><span className={`h-1 flex-1 ${stage==='second'?'bg-primary':'bg-muted'}`}/></div>
      <form onSubmit={submit} className="space-y-5">
        <div><label htmlFor="access-password" className="text-sm font-medium">{stage==='first'?'Primeira senha':'Segunda senha'}</label>
          <div className="relative mt-2"><input id="access-password" autoFocus type={visible?'text':'password'} autoComplete="current-password" required maxLength={256} value={password} onChange={e=>setPassword(e.target.value)} disabled={busy} className="w-full h-12 rounded-md border border-input bg-background px-3 pr-12 focus:outline-none focus:ring-2 focus:ring-ring"/>
          <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1.5" aria-label={visible?'Ocultar senha':'Mostrar senha'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff/>:<Eye/>}</Button></div>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full h-12" disabled={busy}>{busy?'Verificando…':stage==='first'?'Continuar':'Entrar no painel'}<ArrowRight/></Button>
        {stage==='second' && <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={()=>{setStage('first');setPassword('');setError('');}}>Voltar à primeira etapa</Button>}
      </form>
    </section>
  </main>;
}