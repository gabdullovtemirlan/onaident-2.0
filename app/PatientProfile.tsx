'use client';
import {useEffect,useState} from 'react';
import {Avatar,AvatarPicker} from './Avatar';
const points=[[13,20],[37,25],[57,37],[73,55],[84,77],[92,102],[96,132],[98,164]];
const shapes=[
 'M-11 -6 Q-8 -10 1 -9 Q12 -9 12 -4 L10 5 Q9 10 1 10 Q-8 9 -10 5Z',
 'M-9 -7 Q0 -11 9 -6 Q12 -3 9 4 L3 11 Q0 13 -4 10 L-10 3Q-12 -2 -9 -7Z',
 'M-11 -6 Q-8 -13 0 -10 Q7 -13 11 -5 Q15 2 9 9 Q5 14 0 11 Q-8 14 -11 5 Q-14 1 -11 -6Z',
 'M-13 -9 Q-10 -16 -2 -13 Q4 -16 11 -11 Q17 -7 14 1 Q17 8 10 13 Q5 16 0 13 Q-7 16 -12 10 Q-17 5 -14 -1 Q-17 -6 -13 -9Z'];
const options=['Не отмечен','Свой зуб','Отсутствует','Пломба','Коронка','Имплант','Не прорезался'];
const bites=['Не знаю','Нейтральный','Глубокий','Открытый','Перекрёстный','Дистальный','Мезиальный'];
function BitePreview({bite}:{bite:string}){
 const shift= bite==='Дистальный'?10:bite==='Мезиальный'?-10:0;
 const lift= bite==='Глубокий'?7:bite==='Открытый'?-9:0;
 return <svg className="bitePreview" viewBox="0 0 180 74" role="img" aria-label={'Условная схема смыкания: '+bite}>
 <g transform={'translate('+shift+' '+lift+')'}>{[0,1,2,3,4,5].map(i=><path key={i} transform={'translate('+(27+i*21)+' 12)'} fill="url(#enamel)" stroke="#99b3ac" d="M0 2 Q8 -2 16 2 L18 14 Q17 24 12 22 L7 19 Q1 24 -1 16Z"/>)}</g>
 <g transform={'translate('+(bite==='Перекрёстный'?8:0)+' 0)'}>{[0,1,2,3,4,5].map(i=><path key={i} transform={'translate('+(23+i*21)+' 57) scale(1 -1)'} fill="#8daea7" stroke="#698a82" d="M0 2 Q8 -2 16 2 L18 14 Q17 24 12 22 L7 19 Q1 24 -1 16Z"/>)}</g></svg>
}
type Chart={teeth:Record<string,number>,bite:string};
const empty:Chart={teeth:{},bite:bites[0]};
export function PatientProfile({user,save}:{user:{name:string,avatar:string},save:(v:string)=>Promise<void>}){
 const key='onaident.chart.'+user.name;const [chart,C]=useState<Chart>(empty),[ready,R]=useState(false),[notice,N]=useState(''),[selected,S]=useState(11),[avatar,A]=useState(user.avatar||'0-0-0'),[editor,E]=useState(false),[saving,B]=useState(false);
 useEffect(()=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&typeof v.teeth==='object'&&v.teeth&&bites.includes(v.bite))C(v)}catch{}R(true)},[key]);
 function update(next:Chart){C(next);try{localStorage.setItem(key,JSON.stringify(next));N('Сохранено на устройстве')}catch{N('Не удалось сохранить на устройстве')}}
 const kind=selected%10,group=kind<=2?'Резец':kind===3?'Клык':kind<=5?'Премоляр':kind===8?'Зуб мудрости':'Моляр';
 return <div className="patientProfile"><section className="panel identityPanel"><Avatar value={user.avatar} size={68}/><div><small>Пациент</small><h2>{user.name}</h2><button onClick={()=>{A(user.avatar||'0-0-0');E(!editor)}}>{editor?'Закрыть':'Изменить аватар'}</button></div>{editor&&<div className="profileEditor"><AvatarPicker value={avatar} onChange={A}/><button className="primary" disabled={saving} onClick={async()=>{B(true);try{await save(avatar);E(false)}catch{N('Не удалось сохранить аватар')}finally{B(false)}}}>Сохранить аватар</button></div>}</section>
 <section className="panel toothPanel"><div className="overline">Личная карта</div><h2>Мои зубы</h2><p>Коснитесь зуба и отметьте его состояние. Отметки хранятся на этом устройстве.</p>
 <div className="jawLayout"><svg className="jawDraw" viewBox="0 0 270 406" role="group" aria-label="Верхняя и нижняя зубные дуги, 32 позиции">
 <defs><linearGradient id="enamel" x2=".8" y2="1"><stop stopColor="#fff8e9"/><stop offset=".55" stopColor="#c8d7d4"/><stop offset="1" stopColor="#789c97"/></linearGradient><radialGradient id="gums"><stop stopColor="#664c53"/><stop offset="1" stopColor="#42353e"/></radialGradient></defs>
 {[0,1].map(lower=><g key={lower} transform={lower?'translate(0 406) scale(1 -1)':''}><path d="M36 165 C38 75 52 18 134 18 C217 18 231 77 234 165" fill="none" stroke="url(#gums)" strokeWidth="34" strokeLinecap="round"/>
 {[-1,1].flatMap(sign=>points.map(([x,y],i)=>{
 const q=lower?(sign===1?3:4):(sign===1?2:1),id=10*q+i+1,type=i<2?0:i===2?1:i<5?2:3,state=chart.teeth[id]||0;
 const fills=['url(#enamel)','url(#enamel)','transparent','#bcdcd7','#dfc288','#9ac8e7','#766c83'];
 return <g key={id} role="button" tabIndex={0} aria-label={id+', '+options[state]} aria-pressed={selected===id} onClick={()=>S(id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();S(id)}}} transform={'translate('+(135+sign*x)+' '+(y+4)+') rotate('+sign*Math.min(80,i*12)+')'} className="toothTarget">
 <title>{id} · {options[state]}</title><circle r="16" fill="transparent"/><path d={shapes[type]} fill={fills[state]} stroke={selected===id?'#63f2b9':state===2?'#cba4a9':'#839b97'} strokeWidth={selected===id?3:1} strokeDasharray={state===2?'3 2':undefined}/>
 {state!==2&&<path d={type===3?'M-7 -5 Q-2 -2 0 0 L7 -4 M0 0 L-4 7 M0 0 L6 6':type===2?'M-6 1 Q0 -3 6 1': 'M-6 -3 Q0 -5 6 -3'} fill="none" stroke="#668780" opacity=".7" strokeLinecap="round"/>}</g>}))}
 </g>)}<text x="135" y="101">Верхняя</text><text x="135" y="308">Нижняя</text></svg>
 <div className="toothDetails"><small>Зуб {selected}</small><h3>{group}</h3><label>Выбранный зуб<select value={selected} onChange={e=>S(+e.target.value)}>{[1,2,3,4].flatMap(q=>points.map((_,i)=><option key={q*10+i+1}>{q*10+i+1}</option>))}</select></label>
 <div className="stateChoices">{options.map((o,i)=><button disabled={!ready} aria-pressed={(chart.teeth[selected]||0)===i} key={o} onClick={()=>update({...chart,teeth:{...chart.teeth,[selected]:i}})}>{o}</button>)}</div></div></div>
 <label>Прикус по вашей оценке<select disabled={!ready} value={chart.bite} onChange={e=>update({...chart,bite:e.target.value})}>{bites.map(b=><option key={b}>{b}</option>)}</select></label>{chart.bite!=='Не знаю'&&<BitePreview bite={chart.bite}/>}<small role="status">{notice}</small></section></div>
}
