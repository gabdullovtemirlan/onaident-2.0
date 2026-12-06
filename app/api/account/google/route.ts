import {env} from 'cloudflare:workers';
import {cookies} from 'next/headers';
import {createRemoteJWKSet,jwtVerify} from 'jose';
import {cookieName,digest,getAccount,hex} from '../../../account';

export const dynamic='force-dynamic';
const googleKeys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const clientId=()=> (env as unknown as {GOOGLE_CLIENT_ID?:string}).GOOGLE_CLIENT_ID;
const nonceCookie='__Host-ona-google';
function reply(body:object,status=200){
  return Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
}
function cookie(name:string,value:string,maxAge:number){
  return name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+maxAge;
}
export async function GET(){
  const id=clientId();
  if(!id)return reply({enabled:false});
  const nonce=crypto.randomUUID();
  const res=reply({enabled:true,id,nonce});
  res.headers.append('Set-Cookie',cookie(nonceCookie,nonce,600));
  return res;
}
export async function POST(req:Request){
  if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Обновите страницу'},403);
  const id=clientId(),nonce=(await cookies()).get(nonceCookie)?.value;
  if(!id||!nonce)return reply({error:'Откройте окно входа заново'},400);
  if(await getAccount())return reply({error:'Вы уже вошли'},409);
  const body=await req.json().catch(()=>null) as {credential?:unknown}|null;
  if(typeof body?.credential!=='string'||body.credential.length>16000)return reply({error:'Некорректный ответ Google'},400);
  let subject:string;
  let googleName:string|null;
  let googleEmail:string|null;
  try{
    const {payload}=await jwtVerify(body.credential,googleKeys,{audience:id,issuer:['https://accounts.google.com','accounts.google.com'],algorithms:['RS256'],requiredClaims:['sub','iat','exp','nonce']});
    if(!payload.sub||payload.nonce!==nonce)throw Error();
    subject=payload.sub;
    googleName=typeof payload.name==='string' ? payload.name.trim() || null : null;
    googleEmail=payload.email_verified===true && typeof payload.email==='string'
      ? payload.email.trim() || null : null;
  }catch{return reply({error:'Google не подтвердил вход. Попробуйте ещё раз.'},401)}
  const account='google:'+await digest(subject);
  const token=hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const age=30*86400,db=env.DB!;
  await db.batch([
    db.prepare(`INSERT INTO accounts(id,login,salt,hash,avatar,google_name,google_email)
      VALUES(?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET
        google_name=COALESCE(excluded.google_name,accounts.google_name),
        google_email=COALESCE(excluded.google_email,accounts.google_email)`)
      .bind(account,'Пациент '+account.slice(7,23),'','google','m0-0',googleName,googleEmail),
    db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await digest(token),account,Date.now()+age*1000)
  ]);
  const res=reply({ok:true});
  res.headers.append('Set-Cookie',cookie(cookieName,token,age));
  res.headers.append('Set-Cookie',cookie(nonceCookie,'',0));
  return res;
}
