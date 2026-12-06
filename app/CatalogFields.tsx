import {useState} from 'react';
import {MapPin} from 'lucide-react';
import {cities} from './locations';

export function CityField({value}:{value:string}) {
  return <label>Город<select name="city" defaultValue={value}>{cities.map(c=><option key={c}>{c}</option>)}</select></label>;
}

export function MapAddress({city='Астана',address,mapUrl}:{city?:string,address:string,mapUrl?:string}) {
  const region = city==='Астана'?'astana':city==='Алматы'?'almaty':'';
  const query = encodeURIComponent(region ? address : city+', '+address);
  const href = mapUrl || ['https://2gis.kz',region,'search',query].filter(Boolean).join('/');
  return <a className="mapAddress" href={href} target="_top" aria-label={'Открыть адрес на карте: '+city+', '+address}><MapPin size={15}/><span>{address}</span></a>;
}

const referencePrices:Record<string,number> = {
  'Консультация':5000,'Лечение зубов':18000,'Чистка зубов':15000,'Брекеты':350000,'Имплантация':250000
};
export function ServiceBudget() {
  const [service,choose] = useState('Консультация');
  const [budget,setBudget] = useState(String(referencePrices[service]));
  return <><label>Услуга<select name="service" value={service} onChange={e=>{
    choose(e.target.value);setBudget(String(referencePrices[e.target.value]));
  }}>{Object.keys(referencePrices).map(name=><option key={name}>{name}</option>)}</select></label>
  <label>Бюджет до, ₸<input name="budget" type="number" inputMode="numeric" required min={0} max={10000000} value={budget} onChange={e=>setBudget(e.target.value)}/></label>
  <small role="status">Рекомендуемая сумма — {referencePrices[service].toLocaleString('ru-RU')} ₸ по демокаталогу. Вы можете её изменить.</small></>;
}
