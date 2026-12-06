'use client';
import {useEffect,useState} from 'react';
import {DocumentLinks} from './official';
import {cities} from './locations';

const themes=[['dark','Тёмная'],['light','Светлая'],['system','Системная']];
const accents=[['mint','Мята'],['blue','Лазурь'],['lilac','Сирень']];
export function useAppearance(){
  const [accent,setAccent]=useState('mint'),[ready,load]=useState(false);
  useEffect(()=>{document.documentElement.dataset.theme='dark';try{const a=localStorage.getItem('onaident.accent');if(accents.some(([v])=>v===a))setAccent(a!);localStorage.removeItem('onaident.theme')}catch{}load(true)},[]);
  useEffect(()=>{if(ready){document.documentElement.dataset.accent=accent;try{localStorage.setItem('onaident.accent',accent)}catch{}}},[ready,accent]);
  return {accent,setAccent};
}
export function Preferences({city,changeCity,appearance,account,authenticate,logout}:{
 city:string;changeCity:(v:string)=>void;appearance:ReturnType<typeof useAppearance>;account?:string;authenticate:()=>void;logout:()=>void
}){
 return <div className="prefs"><section><h2>Аккаунт</h2><p>{account||'Вы просматриваете каталог как гость'}</p><button onClick={account?logout:authenticate}>{account?'Выйти':'Войти или зарегистрироваться'}</button></section>
 <section><h2>Персонализация</h2><label>Город для поиска<select value={city} onChange={e=>changeCity(e.target.value)}>{cities.map(c=><option key={c}>{c}</option>)}</select></label></section>
 <section><h2>Оформление</h2><h3>Акцентный цвет</h3><div className="prefOptions">{accents.map(([v,t])=><button key={v} aria-pressed={v===appearance.accent} onClick={()=>appearance.setAccent(v)}><i className={'swatch '+v}/>{t}</button>)}</div></section>
 <section><h2>Документы</h2><DocumentLinks/></section>
 <section><h2>Поддержка</h2><p>ТОО «ONAIDENT» · БИН 260640034573</p><a href="tel:+77773973807">+7 777 397 3807</a><a href="mailto:onaident@gmail.com">onaident@gmail.com</a></section></div>
}
