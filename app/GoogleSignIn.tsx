'use client';
import {useEffect,useRef,useState} from 'react';
type Identity={initialize:(config:{client_id:string,nonce:string,callback:(response:{credential:string})=>void})=>void,renderButton:(target:HTMLElement,options:Record<string,string>)=>void};
declare global {interface Window{google?:{accounts:{id:Identity}}}}
let loaded:Promise<void>|undefined;
function loadLibrary(){
  if(window.google)return Promise.resolve();
  if(!loaded)loaded=new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.async=true;
    script.onload=()=>resolve();
    script.onerror=()=>{script.remove();loaded=undefined;reject(Error())};
    document.head.appendChild(script);
  });
  return loaded;
}
export function GoogleSignIn({done}:{done:()=>Promise<void>}){
  const target=useRef<HTMLDivElement>(null),onDone=useRef(done);
  const [error,setError]=useState('');
  onDone.current=done;
  useEffect(()=>{
    let active=true;
    let resize: ResizeObserver | undefined;
    async function setup(){
      const cfg=await fetch('/api/account/google',{cache:'no-store'}).then(r=>r.json()) as {enabled:boolean,id:string,nonce:string};
      if(!active||!cfg.enabled)return;
      await loadLibrary();
      if(!active||!target.current||!window.google)return;
      const api=window.google.accounts.id;
      api.initialize({client_id:cfg.id,nonce:cfg.nonce,callback:async ({credential})=>{
        try{
          const r=await fetch('/api/account/google',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential})});
          if(!r.ok)throw Error(((await r.json()) as {error:string}).error);
          await onDone.current();
        }catch(e){if(active)setError((e as Error).message)}
      }});
      const container=target.current;
      let lastWidth=0;
      const render=()=>{
        const width=Math.min(400,container.clientWidth);
        if(!active || !width || width===lastWidth)return;
        lastWidth=width;
        container.replaceChildren();
        api.renderButton(container,{theme:'filled_black',size:'large',shape:'rectangular',
          locale:'ru',text:'continue_with',width:String(width)});
      };
      render();
      resize=new ResizeObserver(render);
      resize.observe(container);
    }
    setup().catch(()=>{if(active)setError('Google сейчас недоступен. Можно войти по логину.')});
    return ()=>{active=false;resize?.disconnect()};
  },[]);
  return <><div className="googleSignIn" ref={target}/>{error&&<p role="alert">{error}</p>}</>;
}
