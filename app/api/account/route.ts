import {validAvatar} from '../../avatar-code';
import {env} from 'cloudflare:workers';
import {cookies} from 'next/headers';
import {cookieName,digest,hex,getAccount} from '../../account';
import {getChatGPTUser} from '../../chatgpt-auth';
export const dynamic='force-dynamic';
const result=(body:object,status=200,cookie?:string)=>Response.json(body,{status,headers:{
  'Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})
}});
const cookie=(value:string,age:number)=>cookieName+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
const sql=(query:string,...args:(string|number)[])=>env.DB!.prepare(query).bind(...args);
async function encode(password:string,salt:string){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},key,256));
}
async function legacyOwner(){
  const user=await getChatGPTUser();if(!user)return null;
  const id=user.userId;
  const row=await sql(`SELECT 1 ok WHERE NOT EXISTS(SELECT 1 FROM accounts WHERE id=?)
    AND (EXISTS(SELECT 1 FROM doctors WHERE owner=?) OR EXISTS(SELECT 1 FROM clinics WHERE owner=?)
    OR EXISTS(SELECT 1 FROM requests WHERE patient=?) OR EXISTS(SELECT 1 FROM visits WHERE patient=?))`,id,id,id,id,id).first();
  return row?id:null;
}
export async function GET(){return result({canImport:Boolean(await legacyOwner())})}
export async function POST(req:Request){
  const origin=req.headers.get('origin');
  if(!origin || origin!==new URL(req.url).origin && new URL(origin).host!==req.headers.get('host'))return result({error:'Обновите страницу'},403);
  const b=await req.json().catch(()=>null) as Record<string,unknown>|null;
  if(!b)return result({error:'Проверьте данные'},400);
  if(b.action==='logout'){
    const token=(await cookies()).get(cookieName)?.value;
    if(token)await sql('DELETE FROM sessions WHERE token=?',await digest(token)).run();
    return result({ok:true},200,cookie('',0));
  }
  if(b.action!=='register'&&b.action!=='login')return result({error:'Неизвестное действие'},400);
  if(await getAccount())return result({error:'Вы уже вошли в аккаунт'},409);
  const login=String(b.login||'').trim().toLowerCase(),password=b.password;
  if(!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(login)||typeof password!=='string'||password.length<8||password.length>128)
    return result({error:'Логин должен содержать от 3 до 40 символов, пароль — от 8 до 128.'},400);
  const now=Date.now(),windowMs=15*60*1000,end=(Math.floor(now/windowMs)+1)*windowMs;
  const ip=req.headers.get('cf-connecting-ip')||'shared';
  const limit=async(scope:string,max:number)=>{
    const bucket=await digest(scope+':'+end);
    const row=await sql('INSERT INTO auth_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts',bucket,end).first<{attempts:number}>();
    return (row?.attempts||0)>max;
  };
  if(await limit(ip,ip==='shared'?120:40)||await limit(login+':'+ip,15))return result({error:'Слишком много попыток. Попробуйте через 15 минут.'},429);
  const db=env.DB!;
  const maxAge=30*24*3600;
  let accountId:string;
  const statements=[sql('DELETE FROM sessions WHERE expires<=?',now),sql('DELETE FROM auth_limits WHERE expires<=?',now)];
  if(b.action==='register'){
    accountId=(b.importPrevious===true?await legacyOwner():null)||'ona:'+crypto.randomUUID();
    const salt=crypto.randomUUID();
    const avatar=String(b.avatar||'m0-0');
    if(!validAvatar(avatar))return result({error:'Выберите аватар'},400);
    statements.push(sql('INSERT INTO accounts(id,login,salt,hash,avatar) VALUES(?,?,?,?,?)',accountId,login,salt,await encode(password,salt),avatar));
  }else{
    const row=await sql('SELECT id,salt,hash FROM accounts WHERE login=?',login).first<{id:string,salt:string,hash:string}>();
    const hash=await encode(password,row?.salt||'00000000-0000-4000-8000-000000000000');
    let diff=0;const expected=row?.hash||'0'.repeat(64);
    for(let i=0;i<64;i++)diff|=hash.charCodeAt(i)^expected.charCodeAt(i);
    if(!row||diff)return result({error:'Проверьте логин и пароль'},401);
    accountId=row.id;
  }
  const token=hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  statements.push(sql('INSERT INTO sessions VALUES(?,?,?)',await digest(token),accountId,now+maxAge*1000));
  try{await db.batch(statements)}catch(e){if(String(e).includes('UNIQUE constraint'))return result({error:'Этот логин или профиль уже зарегистрирован'},409);throw e}
  return result({ok:true},200,cookie(token,maxAge));
}
