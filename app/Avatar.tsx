'use client';
import {useState} from 'react';
import {validAvatar} from './avatar-code';

const backgrounds = ['#c9eadb','#bdd8ec','#ddc9ec','#f1cfba'];
function parts(value:string){
  const code = validAvatar(value) ? value : 'm0-0';
  return {portrait:code.slice(0,-2), background:Number(code.slice(-1))};
}
export function Avatar({value='m0-0',size=36}:{value?:string,size?:number}){
  const {portrait,background} = parts(value);
  return <img alt="" width={size} height={size} className="patientAvatar" style={{background:backgrounds[background]}} src={'/avatars/'+portrait+'.svg'}/>;
}
export function AvatarPicker({value,onChange}:{value:string,onChange:(v:string)=>void}){
  const {portrait,background} = parts(value);
  const [category,setCategory] = useState(portrait.startsWith('f')?'f':'m');
  return <fieldset className="avatarChooser"><legend>Ваш аватар</legend>
    <Avatar value={value} size={86}/>
    <div className="switch avatarCategories" role="group" aria-label="Категория аватаров">
      {Object.entries({m:'Мужские',f:'Женские'}).map(([id,label])=><button type="button" key={id} aria-pressed={category===id} onClick={()=>setCategory(id)}>{label}</button>)}
    </div>
    <div className="faceChoices" role="group" aria-label="Выберите аватар">
      {Array.from({length:8},(_,i)=>{
        const id=category+i, code=id+'-'+background;
        return <button key={id} type="button" aria-label={(category==='m'?'Мужской':'Женский')+' аватар '+(i+1)} aria-pressed={id===portrait} onClick={()=>onChange(code)}><Avatar value={code}/></button>;
      })}
    </div>
    <div className="backdrops" role="group" aria-label="Цвет фона">{backgrounds.map((color,i)=><button type="button" key={color} style={{background:color}} aria-label={['Мята','Небо','Сирень','Персик'][i]} aria-pressed={background===i} onClick={()=>onChange(portrait+'-'+i)}>{background===i?'✓':''}</button>)}</div>
    <small>Avataaars · Pablo Stanley / DiceBear</small>
  </fieldset>
}
