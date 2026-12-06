export function RequestPulse({milliseconds}:{milliseconds:number}){
 const hours=milliseconds>=3600000,amount=Math.max(1,Math.ceil(milliseconds/(hours?3600000:60000)));
 return <div className="requestPulse"><div className="beacon" aria-hidden="true"><i/><i/><img src="/enamel.webp" alt=""/></div><div><small>Заявка опубликована</small><div className="timeLeft"><b>{amount}</b><span>{hours?'ч':'мин'} до закрытия</span></div></div></div>
}
