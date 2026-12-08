import { queryOptions } from '@tanstack/react-query';
import { loadStorefront,loadWorkspace } from './workspace.functions';
export const storefrontQuery=queryOptions({queryKey:['storefront'],queryFn:()=>loadStorefront(),staleTime:0});
export const workspaceQuery=(userId:string)=>queryOptions({queryKey:['workspace',userId],queryFn:()=>loadWorkspace(),staleTime:Infinity});