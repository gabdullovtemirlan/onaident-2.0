import {env} from 'cloudflare:workers';
import {cookies} from 'next/headers';

export const cookieName='__Host-onaident';
export const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export async function digest(value:string){
  return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
}
export async function getAccount(){
  const token=(await cookies()).get(cookieName)?.value;
  if(!token||!/^[0-9a-f]{64}$/.test(token))return null;
  return env.DB!.prepare('SELECT a.id userId,a.login fullName,a.avatar avatar FROM sessions s JOIN accounts a ON a.id=s.account WHERE s.token=? AND s.expires>?')
    .bind(await digest(token),Date.now()).first<{userId:string,fullName:string,avatar:string}>();
}
