'use client';
import {useEffect,useRef,useState} from 'react';
import {Check} from 'lucide-react';
import {initialOutfit,palette,readOutfit,type Outfit} from './wardrobe';

function image(src:string):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src});
}
const fabrics=new Map<string,Promise<HTMLCanvasElement>>();
function fabric(kind:Outfit['kind'],colour:number){
  const key=kind+colour;
  let pending=fabrics.get(key);
  if(!pending){
    pending=image(kind==='coat'?'/lab-coat.webp':'/scrubs.webp').then(img=>{
      const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
      const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0);
      if(kind==='scrubs'&&colour===0 || kind==='coat'&&colour===5)return canvas;
      const pixels=ctx.getImageData(0,0,img.width,img.height);
      const rgb=palette[colour].hex.slice(1).match(/../g)!.map(s=>parseInt(s,16));
      for(let i=0;i<pixels.data.length;i+=4){
        if(!pixels.data[i+3])continue;
        const luminance=.2126*pixels.data[i]+.7152*pixels.data[i+1]+.0722*pixels.data[i+2];
        const shade=Math.pow(luminance/(kind==='coat'?222:71),kind==='coat'?1.65:.74);
        for(let c=0;c<3;c++)pixels.data[i+c]=rgb[c]*shade;
      }
      ctx.putImageData(pixels,0,0);return canvas;
    }).catch(err=>{fabrics.delete(key);throw err});
    fabrics.set(key,pending);
  }
  return pending;
}
type Props={existing?:string;original?:string;settings?:string};
export default function DoctorPhoto({existing,original,settings}:Props){
  const canvas=useRef<HTMLCanvasElement>(null),input=useRef<HTMLInputElement>(null);
  const upload=useRef(0);
  const [source,setSource]=useState(original||''),[outfit,setOutfit]=useState<Outfit>(()=>readOutfit(settings||'')||initialOutfit);
  const [face,setFace]=useState<HTMLImageElement|null>(null),[loading,setLoading]=useState(false);
  const [result,setResult]=useState(''),[error,setError]=useState('');
  function change(patch:Partial<Outfit>){setResult('');setOutfit(o=>({...o,...patch}))}
  useEffect(()=>{
    let active=true;setFace(null);
    if(source)image(source).then(img=>{if(active)setFace(img)}).catch(()=>{if(active)setError('Выберите фото ещё раз.')});
    return ()=>{active=false};
  },[source]);
  useEffect(()=>{
    if(!face)return;
    let active=true;setResult('');
    fabric(outfit.kind,outfit.colour).then(shirt=>{
      if(!active||!canvas.current)return;
      const size=384,ctx=canvas.current.getContext('2d')!,side=Math.min(face.width,face.height);
      ctx.fillStyle='#192426';ctx.fillRect(0,0,size,size);
      ctx.drawImage(face,(face.width-side)/2,(face.height-side)*outfit.offset/100,side,side,0,0,size,size);
      const w=size*outfit.width/100;ctx.drawImage(shirt,(size-w)/2,size*outfit.neck/100,w,w*shirt.height/shirt.width);
      setError('');setResult(canvas.current.toDataURL('image/jpeg',.85));
    }).catch(()=>{if(active)setError('Не удалось загрузить одежду. Выберите другой вариант.')});
    return ()=>{active=false};
  },[face,outfit]);
  useEffect(()=>{input.current?.setCustomValidity(error||((loading||source&&!result)?'Дождитесь подготовки портрета.':''))},[error,source,result,loading]);
  async function selectFile(file?:File){
    const token=++upload.current;setError('');setResult('');
    if(!file){setSource(original||'');setLoading(false);return}
    setSource('');setLoading(true);
    const url=URL.createObjectURL(file);
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error();
      const img=await image(url);if(token!==upload.current)return;
      const ratio=Math.min(1,720/Math.max(img.width,img.height));
      const base=document.createElement('canvas');base.width=Math.max(1,Math.round(img.width*ratio));base.height=Math.max(1,Math.round(img.height*ratio));
      const ctx=base.getContext('2d')!;ctx.fillStyle='#192426';ctx.fillRect(0,0,base.width,base.height);ctx.drawImage(img,0,0,base.width,base.height);
      setSource(base.toDataURL('image/jpeg',.80));
    }catch{if(token===upload.current)setError('Выберите JPG, PNG или WebP до 12 МБ.')}
    finally{URL.revokeObjectURL(url);if(token===upload.current)setLoading(false)}
  }
  return <fieldset className="photoEditor"><legend>Портрет врача</legend>
    <p>Фото анфас, без очков и головного убора. Оставьте в кадре голову и плечи.</p>
    <label>{existing?'Заменить фото':'Загрузить своё фото'}<input ref={input} type="file" accept="image/jpeg,image/png,image/webp" required={!existing&&!original} onChange={e=>selectFile(e.target.files?.[0])}/></label>
    {source?<><canvas ref={canvas} width="384" height="384" aria-label="Предпросмотр портрета"/>
    <div className="outfitTypes" role="group" aria-label="Одежда врача">{(['scrubs','coat'] as const).map(kind=><button type="button" key={kind} aria-pressed={outfit.kind===kind} onClick={()=>change({kind,colour:kind==='coat'?5:0})}>{kind==='coat'?'Халат':'Хирургическая форма'}</button>)}</div>
    <div className="fabricChoices" role="group" aria-label="Цвет одежды"><span>Цвет · {palette[outfit.colour].name}</span><div>{palette.map((c,i)=><button type="button" key={c.hex} aria-label={c.name} title={c.name} aria-pressed={outfit.colour===i} onClick={()=>change({colour:i})}><i style={{background:c.hex,color:i===5?'#172321':'white'}}>{outfit.colour===i&&<Check size={16}/>}</i></button>)}</div></div>
    <details><summary>Посадка и кадр</summary>
    <label>Положение кадра<input type="range" min="0" max="100" value={outfit.offset} onChange={e=>change({offset:+e.target.value})}/></label>
    <label>Линия воротника<input type="range" min="42" max="90" value={outfit.neck} onChange={e=>change({neck:+e.target.value})}/></label>
    <label>Ширина плеч<input type="range" min="80" max="195" value={outfit.width} onChange={e=>change({width:+e.target.value})}/></label></details></>:existing&&<><img src={existing} alt="Текущий портрет"/><small>Загрузите исходное фото один раз, чтобы менять одежду этого портрета.</small></>}
    {error&&<p role="alert">{error}</p>}
    <input type="hidden" name="portrait" value={result}/><input type="hidden" name="original" value={source}/><input type="hidden" name="outfit" value={JSON.stringify(outfit)}/>
    <label className="photoConfirm"><input type="checkbox" name="photoConfirmed" value="yes" required/>На фото я, без очков и головного убора, смотрю в камеру. Одежда расположена ниже лица.</label>
  </fieldset>
}
