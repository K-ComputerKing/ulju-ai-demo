// All computations use the existing fictional candidate dataset, not external AI or administrative databases.
export function summarize(parcels, overrides = {}) {
  const risks = ['높음','보통','낮음'].map(label=>({label,count:parcels.filter(p=>p.risk===label).length}));
  const regions = [...new Set(parcels.map(p=>p.region))].map(label=>({label,count:parcels.filter(p=>p.region===label).length,high:parcels.filter(p=>p.region===label&&p.riskKey==='high').length})).sort((a,b)=>b.count-a.count||b.high-a.high||a.label.localeCompare(b.label,'ko'));
  const status = ['미배정','점검 예정','점검 완료'].map(label=>({label,count:parcels.filter(p=>(overrides[p.id]||p.status)===label).length}));
  return {total:parcels.length,risks,regions,status,area:parcels.reduce((sum,p)=>sum+p.area,0)};
}
export function timeline(parcel) {
  return [0,.06,.11,.36,.77,1].map((fraction,i)=>({label:`${i+4}월`,value:Number((parcel.change*fraction).toFixed(1))}));
}
export function distanceKm(a,b) {
  const rad=Math.PI/180, dLat=(b.lat-a.lat)*rad,dLng=(b.lng-a.lng)*rad;
  const h=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2;
  return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));
}
export function inspectionRoute(parcels, overrides={}) {
  const remaining=parcels.filter(p=>p.riskKey==='high'&&(overrides[p.id]||p.status)!=='점검 완료').sort((a,b)=>b.change-a.change||a.id.localeCompare(b.id));
  if(!remaining.length)return {stops:[],distance:0};
  const stops=[remaining.shift()];let distance=0;
  while(remaining.length&&stops.length<3){const from=stops.at(-1);let index=0;for(let i=1;i<remaining.length;i++)if(distanceKm(from,remaining[i])<distanceKm(from,remaining[index]))index=i;const next=remaining.splice(index,1)[0];distance+=distanceKm(from,next);stops.push(next);}
  return {stops,distance:Number(distance.toFixed(2))};
}
