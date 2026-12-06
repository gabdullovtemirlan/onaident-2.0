import {validAvatar} from '../../avatar-code';
import {readOutfit} from '../../wardrobe';
import {cities} from '../../locations';
import { consentEdition } from '../../legal/edition';
import {env} from 'cloudflare:workers';
import {getAccount} from '../../account';
export const dynamic='force-dynamic';
const q=(sql:string,...v:(string|number)[])=>env.DB!.prepare(sql).bind(...v);
const rows=async(sql:string,...v:(string|number)[])=>(await q(sql,...v).all()).results;
const send=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const now=()=>new Date(Date.now()+5*3600000).toISOString().slice(0,16);
const join=' FROM visits v JOIN slots s ON s.id=v.slot JOIN doctors d ON d.id=s.doctor LEFT JOIN clinics c ON c.id=v.clinic ';
// Older requests used a consent receipt as their only persisted creation time.
const deadline="COALESCE(r.expiresAt,(SELECT unixepoch(acceptedAt)*1000+21600000 FROM patient_consents WHERE record=r.id),0)";
const liveRequest="r.status='open' AND "+deadline+">unixepoch('now')*1000";
export async function GET(){
const u=await getAccount(),uid=u?.userId||'';
const [clinics,doctors,slots,myClinic,myDoctor,visits,requests,offers]=await Promise.all([
 rows('SELECT id,name,address,city,mapUrl FROM clinics ORDER BY name'),rows('SELECT id,name,specialty,clinic,address,price,city,photoVersion,education,experience FROM doctors WHERE removed=0 ORDER BY name'),
 rows("SELECT s.* FROM slots s JOIN doctors d ON d.id=s.doctor WHERE d.removed=0 AND time>? AND NOT EXISTS(SELECT 1 FROM visits v WHERE v.slot=s.id AND status!='cancelled') ORDER BY time",now()),
 q('SELECT id,name,address,invite,city,mapUrl FROM clinics WHERE owner=?',uid).first(),q('SELECT id,name,specialty,price,clinic,address,city,photoVersion,education,experience FROM doctors WHERE owner=?',uid).first(),
 rows('SELECT v.id,v.name,v.status,v.price,s.time,d.name doctor,COALESCE(c.name,d.address) place,v.patient=? mine,d.owner=? treating,c.owner=? admin'+join+'WHERE v.patient=? OR d.owner=? OR c.owner=? ORDER BY s.time',uid,uid,uid,uid,uid,uid),
 rows(`SELECT r.id,service,budget,CASE WHEN ${liveRequest} THEN 'open' ELSE 'closed' END status,
 ${deadline} expiresAt,r.status='open' expiredWhenDue,city,patient=? mine FROM requests r WHERE patient=? OR (${liveRequest} AND EXISTS(SELECT 1 FROM doctors WHERE owner=?)) ORDER BY r.rowid DESC`,uid,uid,uid),
 rows('SELECT o.*,d.name,s.time FROM offers o JOIN doctors d ON d.id=o.doctor JOIN slots s ON s.id=o.slot JOIN requests r ON r.id=o.request WHERE r.patient=? OR d.owner=?',uid,uid)]);
return send({user:u?{name:u.fullName,avatar:u.avatar}:null,clinics,doctors,slots,myClinic,myDoctor,visits,requests,offers});
}
export async function POST(req:Request){
const u=await getAccount();if(!u)return send({error:'Войдите, чтобы продолжить'},401);
if(req.headers.get('origin')!==new URL(req.url).origin && new URL(req.headers.get('origin')||'https://invalid').host!==req.headers.get('host'))return send({error:'Обновите страницу'},403);
const b=await req.json() as Record<string,string>,id=crypto.randomUUID(),uid=u.userId;
function str(k:string,max=120){const v=b[k];if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Проверьте заполненные поля');return v.trim()}
function price(k:string){const v=Number(b[k]);if(b[k]===''||!Number.isSafeInteger(v)||v<0||v>10000000)throw Error('Проверьте сумму');return v}
try{
const city=b.city??'Астана';
if (['request','doctor','clinic'].includes(b.action) && !cities.includes(city)) return send({error:'Выберите город из списка'},400);
const recordsConsent = b.action === 'request' || b.action === 'book';
if (recordsConsent && b.consent !== consentEdition) {
  return send({error:'Подтвердите согласие на обработку персональных данных'},400);
}
function receipt(table:'visits'|'requests') {
  return q(`INSERT INTO patient_consents (record,patient,action,edition,acceptedAt)
    SELECT id,patient,?,?,? FROM ${table} WHERE id=? AND patient=?`,
    b.action,consentEdition,new Date().toISOString(),id,uid);
}
let stmt;
switch(b.action){
case 'avatar':{const avatar=str('avatar');if(!validAvatar(avatar))throw Error('Выберите аватар');stmt=q('UPDATE accounts SET avatar=? WHERE id=?',avatar,uid);break}
case 'clinic':{
const mapUrl=String(b.mapUrl||'').trim();
if(mapUrl&&!/^https:\/\/(?:2gis\.(?:kz|ru)|2gis\.pro|go\.2gis\.com)\/[^\s]+$/i.test(mapUrl)) throw Error('Укажите ссылку на адрес из 2ГИС');
stmt=q('INSERT INTO clinics (id,owner,name,address,invite,city,mapUrl) VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name,address=excluded.address,city=excluded.city,mapUrl=excluded.mapUrl',id,uid,str('name'),str('address'),crypto.randomUUID(),city,mapUrl);break;}
case 'rotate':stmt=q('UPDATE clinics SET invite=? WHERE owner=?',crypto.randomUUID(),uid);break;
case 'doctor':{
const invite=String(b.invite||'').trim();const c=invite?await q('SELECT id FROM clinics WHERE invite=?',invite).first<{id:string}>():null;
if(invite&&!c)throw Error('Код приглашения недействителен');
const education=str('education',300),experience=Number(str('experience'));
if(!Number.isInteger(experience)||experience<0||experience>80)throw Error('Проверьте стаж работы');
stmt=q(`INSERT INTO doctors(id,owner,name,specialty,clinic,address,price,city,education,experience)
VALUES(?,?,?,?,NULLIF(?,''),?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name,specialty=excluded.specialty,
clinic=COALESCE(excluded.clinic,doctors.clinic),address=excluded.address,price=excluded.price,city=excluded.city,education=excluded.education,experience=excluded.experience`,
id,uid,str('name'),str('specialty'),c?.id||'',str('address'),price('price'),city,education,experience);
break}
case 'deleteDoctor':{
const doctor=str('id');
const mine='SELECT id FROM doctors WHERE id=? AND owner=? AND removed=0';
const result=await env.DB!.batch([
q(`UPDATE visits SET status='cancelled' WHERE status='booked' AND slot IN(SELECT id FROM slots WHERE doctor IN(${mine}))`,doctor,uid),
q(`DELETE FROM offers WHERE doctor IN(${mine})`,doctor,uid),
q(`DELETE FROM slots WHERE doctor IN(${mine}) AND NOT EXISTS(SELECT 1 FROM visits WHERE slot=slots.id)`,doctor,uid),
q("UPDATE doctors SET removed=1,owner=?,portrait=NULL,original=NULL,outfit=NULL,photoVersion=NULL,education=NULL,experience=NULL,clinic=NULL WHERE id=? AND owner=? AND removed=0",'removed:'+id,doctor,uid)]);
if(!result[3].meta.changes)throw Error('Профиль недоступен');
return send({ok:true})}
case 'slot':{const t=str('time');if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)||!Number.isFinite(Date.parse(t+'+05:00'))||t<=now())throw Error('Выберите будущее время');stmt=q('INSERT INTO slots SELECT ?,id,? FROM doctors WHERE owner=?',id,t,uid);break}
case 'removeSlot':stmt=q('DELETE FROM slots WHERE id=? AND doctor IN(SELECT id FROM doctors WHERE owner=?) AND NOT EXISTS(SELECT 1 FROM visits WHERE slot=slots.id) AND NOT EXISTS(SELECT 1 FROM offers WHERE slot=slots.id)',str('id'),uid);break;
case 'request':stmt=q("INSERT INTO requests (id,patient,service,budget,status,city,expiresAt) VALUES(?,?,?,?,'open',?,(unixepoch('now')+21600)*1000)",id,uid,str('service'),price('budget'),city);break;
case 'close':stmt=q("UPDATE requests SET status='closed' WHERE id=? AND patient=? AND status='open'",str('id'),uid);break;
case 'offer':stmt=q("INSERT INTO offers SELECT ?,r.id,d.id,s.id,? FROM requests r,doctors d JOIN slots s ON s.doctor=d.id WHERE r.id=? AND "+liveRequest+" AND r.patient<>? AND d.owner=? AND s.id=? AND s.time>? AND NOT EXISTS(SELECT 1 FROM visits WHERE slot=s.id AND status!='cancelled') ON CONFLICT(request,doctor) DO UPDATE SET price=excluded.price,slot=excluded.slot",id,price('price'),str('request'),uid,uid,str('slot'),now());break;
case 'book':{
const offer=String(b.offer||'');const ins=q("INSERT INTO visits SELECT ?,s.id,?,?,'booked',COALESCE(o.price,d.price),d.clinic FROM slots s JOIN doctors d ON d.id=s.doctor LEFT JOIN offers o ON o.id=? AND o.slot=s.id WHERE d.removed=0 AND s.id=? AND s.time>? AND (?='' OR EXISTS(SELECT 1 FROM requests r WHERE r.id=o.request AND r.patient=? AND "+liveRequest+")) AND NOT EXISTS(SELECT 1 FROM visits WHERE slot=s.id AND status!='cancelled')",id,uid,str('name'),offer,str('slot'),now(),offer,uid);
const result=await env.DB!.batch([ins,q("UPDATE requests SET status='closed' WHERE id=(SELECT request FROM offers WHERE id=?) AND patient=? AND EXISTS(SELECT 1 FROM visits WHERE id=?)",offer,uid,id),receipt('visits')]);if(!result[0].meta.changes)throw Error('Время уже недоступно');return send({ok:true})}
case 'cancel':case 'complete':stmt=q("UPDATE visits SET status=? WHERE id=? AND status='booked' AND slot IN(SELECT s.id FROM slots s JOIN doctors d ON d.id=s.doctor LEFT JOIN clinics c ON c.id=visits.clinic WHERE ((?='cancel' AND visits.patient=?) OR d.owner=? OR c.owner=?) AND ((?='complete' AND s.time<=?) OR (?='cancel' AND s.time>?)))",b.action==='cancel'?'cancelled':'done',str('id'),b.action,uid,uid,uid,b.action,now(),b.action,now());break;
default:return send({error:'Неизвестное действие'},400)}
const r=b.action==='request'?(await env.DB!.batch([stmt,receipt('requests')]))[0]:await stmt.run();if(!r.meta.changes)throw Error('Действие недоступно. Обновите список.');return send({ok:true});
}catch(e){const msg=String((e as Error).message);return send({error:/D1|SQLITE/i.test(msg)?'Не удалось сохранить. Проверьте, свободно ли это время.':msg},409)}
}
