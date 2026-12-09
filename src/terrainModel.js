// All synthetic heights are illustrative, not measured at the demo coordinates.
export function scenarioFor(parcel) {
  return parcel.id === 'DEMO-SN-01' ? {base:24.2,depth:1.8} : parcel.id === 'DEMO-OY-01' ? {base:18.4,depth:2.1} : {base:20,depth:1.2};
}
export function volume(area, depth) { return Math.round(Math.max(0,area)*Math.max(0,depth)*100)/100; }
export function transect(parcel) {
  const half=50, delta=half/(111320*Math.cos(parcel.lat*Math.PI/180));
  return Array.from({length:21},(_,i)=>({lat:parcel.lat,lng:parcel.lng+delta*(i/10-1),distance:i*5}));
}
export function mockProfile(base,depth) {
  return Array.from({length:21},(_,i)=>{const before=base+0.12*Math.sin(i*.65);const ramp=Math.max(0,Math.min(1,(i-5)/2,(15-i)/2));return {distance:i*5,before,after:before+depth*ramp};});
}
