import { createFileRoute } from '@tanstack/react-router';
import { LoginScreen } from '@/features/gevga/LoginScreen';
export const Route=createFileRoute('/auth')({
  head:()=>({meta:[{title:'GEVGA 3D — Acesso ao painel'},{name:'description',content:'Acesso privado em duas etapas ao painel GEVGA 3D.'},{property:'og:title',content:'GEVGA 3D — Acesso ao painel'},{property:'og:description',content:'Acesso privado ao painel de gestão GEVGA 3D.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component:LoginScreen,
});