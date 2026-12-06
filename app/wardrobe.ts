export const palette = [
  {name:'Бирюзовый',hex:'#235b60'}, {name:'Тёмно-синий',hex:'#344b73'},
  {name:'Шалфей',hex:'#79927f'}, {name:'Графит',hex:'#50565c'},
  {name:'Бордовый',hex:'#854457'}, {name:'Белый',hex:'#e5e7e9'},
] as const;
export type Outfit = {kind:'scrubs'|'coat';colour:number;offset:number;neck:number;width:number};
export const initialOutfit:Outfit={kind:'scrubs',colour:0,offset:50,neck:67,width:145};
export function readOutfit(value:string):Outfit|null {
  try{
    const v=JSON.parse(value);
    const inRange=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max;
    if(!v || !['scrubs','coat'].includes(v.kind)||!inRange(v.colour,0,palette.length-1)||
      !inRange(v.offset,0,100)||!inRange(v.neck,42,90)||!inRange(v.width,80,195))return null;
    const {kind,colour,offset,neck,width}=v;
    return {kind,colour,offset,neck,width};
  }catch{return null}
}
