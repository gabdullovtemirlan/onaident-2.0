'use client';
import {useEffect,useState} from 'react';
import {AvatarPicker} from './Avatar';
import {GoogleSignIn} from './GoogleSignIn';
import {DocumentLinks} from './official';
export function AccountForm({done,specialists=false}:{specialists?:boolean,done:()=>Promise<void>}){
  const [avatar,A]=useState('m0-0');
  const [mode,setMode]=useState('register'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[canImport,allow]=useState(false);
  useEffect(()=>{fetch('/api/account',{cache:'no-store'}).then(r=>r.json()).then(d=>allow(Boolean((d as {canImport:boolean}).canImport))).catch(()=>{})},[]);
  return <><h2>{mode==='register'?'Создать аккаунт':'Войти в ONAIDENT'}</h2>
  <div className="switch authSwitch">{[['register','Регистрация'],['login','Вход']].map(([v,t])=><button key={v} aria-pressed={v===mode} onClick={()=>{setMode(v);setError('')}}>{t}</button>)}</div>
  <GoogleSignIn done={done}/><form key={mode} onSubmit={async e=>{
    e.preventDefault();if(busy)return;setBusy(true);setError('');
    const f=new FormData(e.currentTarget);
    try{const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:mode,avatar,login:f.get('login'),password:f.get('password'),importPrevious:f.has('legacy')})});
      if(!r.ok)throw Error(((await r.json()) as {error:string}).error);await done();
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }}>
    <label>Логин<input autoComplete="username" name="login" required pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{2,39}" minLength={3} maxLength={40} autoCapitalize="none" spellCheck={false} placeholder="Например, timur.dent"/></label>
    {mode==='register'&&<small>От 3 символов. Латинские буквы и цифры, точка, дефис или подчёркивание.</small>}
    <label>Пароль<input name="password" type="password" autoComplete={mode==='register'?'new-password':'current-password'} required minLength={8} maxLength={128} placeholder="От 8 символов"/></label>
    {mode==='register'&&!specialists&&<AvatarPicker value={avatar} onChange={A}/>}
    {mode==='register'&&canImport&&<label className="inlineCheck"><input type="checkbox" name="legacy" defaultChecked/>Перенести мои записи и кабинеты из прежнего профиля</label>}
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="primary" disabled={busy}>{busy?'Подождите…':mode==='register'?'Зарегистрироваться':'Войти'}</button>
  </form><DocumentLinks/></>
}
