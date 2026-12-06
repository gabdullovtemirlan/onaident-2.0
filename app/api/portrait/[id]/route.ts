import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const row=await env.DB!.prepare('SELECT portrait FROM doctors WHERE id=? AND removed=0').bind(id).first<{portrait:string|null}>();
  if(!row?.portrait)return new Response(null,{status:404});
  const bytes=Uint8Array.from(atob(row.portrait),c=>c.charCodeAt(0));
  return new Response(bytes,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
