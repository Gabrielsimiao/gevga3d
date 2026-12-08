import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { workspaceQuery } from '@/features/gevga/queries';
import { useWorkspace } from '@/features/gevga/workspace';
export const Route=createFileRoute('/_authenticated')({
  ssr:false,
  beforeLoad:async()=>{
    const {data,error}=await supabase.auth.getUser();
    if(error || !data.user) throw redirect({to:'/auth'});
    const {data:verified,error:verifyError}=await supabase.rpc('panel_session_verified');
    if(verifyError || !verified) throw redirect({to:'/auth'});
    return {panelUserId:data.user.id};
  },
  loader:({context})=>context.queryClient.ensureQueryData(workspaceQuery(context.panelUserId)),
  component:ProtectedWorkspace,
});
function ProtectedWorkspace() {
  const {panelUserId}=Route.useRouteContext();
  const {data}=useSuspenseQuery(workspaceQuery(panelUserId));
  const workspace=useWorkspace();
  useEffect(()=>workspace.loadData(data),[data,workspace.loadData]);
  return workspace.ready && workspace.readyUserId===panelUserId ? <Outlet/> : <div className="min-h-screen bg-background text-muted-foreground grid place-items-center">Carregando seus dados…</div>;
}