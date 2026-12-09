import {useEffect,useRef,useState} from 'react';
import {scenarioFor,volume,transect,mockProfile} from './terrainModel';
import './TerrainAnalysis.css';

function Profile({rows,live=false}) {
  const values=rows.flatMap(p=>live?[p.height]:[p.before,p.after]);
  const low=Math.floor(Math.min(...values)-.2),high=Math.ceil(Math.max(...values)+.2);
  const x=d=>48+d*5.6,y=h=>205-(h-low)/(high-low)*158;
  const line=k=>rows.map((p,i)=>`${i?'L':'M'}${x(p.distance)} ${y(p[k])}`).join(' ');
  return <svg viewBox="0 0 640 250" className="ta-profile" role="img" aria-label={live?'브이월드 지형 표본 단면':'가상 성토 전후 지형 단면'}>{[0,.25,.5,.75,1].map(f=><g key={f}><path d={`M48 ${y(low+f*(high-low))}H608`} stroke="#385563" strokeDasharray="4 5"/><text x="40" y={y(low+f*(high-low))+4} textAnchor="end">{(low+f*(high-low)).toFixed(1)}m</text></g>)}<path d="M48 38V205H608" stroke="#78949e" fill="none"/>{!live&&<><path d={`${line('after')} ${rows.slice().reverse().map(p=>`L${x(p.distance)} ${y(p.before)}`).join(' ')} Z`} fill="#dc895c" fillOpacity=".35"/><path d={line('before')} stroke="#81caa4" strokeDasharray="6 4" fill="none" strokeWidth="2.5"/></>}<path d={line(live?'height':'after')} fill="none" stroke={live?'#73d8f0':'#ff9c75'} strokeWidth="3" strokeLinejoin="round"/>{[0,25,50,75,100].map(d=><text key={d} x={x(d)} y="226" textAnchor="middle">{d}m</text>)}<text x="328" y="244" textAnchor="middle">동서 방향 단면 거리 (약 100m)</text></svg>;
}
function Model({depth,base,showAfter}) {
  const lift=showAfter?depth*25:0;
  return <svg className="ta-model" viewBox="0 0 650 390" role="img" aria-label="높이 차이를 과장한 가상 농지 입체 모형">
    <defs><pattern id="ta-crops" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(27)"><rect width="15" height="15" fill="#73956b"/><path d="M0 4H15M0 10H15" stroke="#a6bb83" strokeWidth="2"/></pattern><linearGradient id="ta-earth" x2="0" y2="1"><stop stopColor="#cc9e6c"/><stop offset="1" stopColor="#a7764b"/></linearGradient></defs>
    <path d="M34 185L372 69 615 194 278 317Z" fill="url(#ta-crops)" stroke="#a1b68a"/><path d="M34 185L278 317V335L34 203Z" fill="#606c4c"/><path d="M278 317L615 194V212L278 335Z" fill="#485d43"/>
    {[0,1,2,3].map(i=><path key={i} d={`M${48+i*76} ${180-i*26}l242 132`} fill="none" stroke="#c1c9a1" strokeWidth="3"/>)}
    <path d="M34 185L372 69M115 229L453 113M197 273L535 157M278 317L615 194" stroke="#d4ceae" strokeWidth="3" fill="none"/>
    <g style={{transition:'transform .4s'}}><path d={`M198 ${183-lift}L349 ${131-lift} 457 ${188-lift} 305 ${242-lift}Z`} fill={showAfter?'#b99065':'url(#ta-crops)'} stroke={showAfter?'#ff8468':'#e5e7bc'} strokeWidth="2.5"/><path d={`M198 ${183-lift}L305 ${242-lift}V242L198 183Z`} fill="url(#ta-earth)"/><path d={`M305 ${242-lift}L457 ${188-lift}V188L305 242Z`} fill="#97613f"/></g>
    {showAfter&&<><path d={`M198 183L349 131 457 188 305 242Z`} stroke="#f0c7a3" strokeDasharray="6 5" fill="none"/><path d={`M468 188H493M468 ${188-lift}H493M484 188V${188-lift}`} stroke="#ff9c75" strokeWidth="2.5" fill="none"/><rect x="485" y={Math.max(30,165-lift)} width="112" height="33" rx="5" fill="#9d473b"/><text x="541" y={Math.max(30,165-lift)+22} textAnchor="middle" fill="#fff" fontSize="17" fontWeight="bold">+{depth.toFixed(1)}m</text></>}
    <text x="40" y="38" fill="#d4ebef" fontSize="15">모의 지형 · 수직 방향 과장</text><text x="40" y="60" fill="#a2c0cc" fontSize="12">기준 가정 표고 {base.toFixed(1)}m</text><text x="325" y="365" fill="#a2c0cc" textAnchor="middle" fontSize="13">가상 입체 모형 · 실제 지형 또는 필지 경계 아님</text>
  </svg>;
}
export default function TerrainAnalysis({parcel,onClose,initialLive=false,initialReport=false}) {
  const dialog=useRef(null), frame=useRef(null);
  const scenario=scenarioFor(parcel);
  const [mode,setMode]=useState(initialLive?'live':'mock');
  const [depth,setDepth]=useState(scenario.depth);
  const [area,setArea]=useState(parcel.area);
  const [after,setAfter]=useState(true);
  const [live,setLive]=useState({state:'waiting',message:'3D 지도 및 지형 표본을 불러오는 중…'});
  const [revision,setRevision]=useState(0);
  const [report,setReport]=useState(initialReport);
  const key=import.meta.env.VITE_VWORLD_API_KEY;
  const rows=mockProfile(scenario.base,depth);
  const liveRows=live.rows;
  const valid=Array.isArray(liveRows)&&liveRows.length===21&&liveRows.every(p=>Number.isFinite(p.height)&&Number.isFinite(p.distance));
  useEffect(()=>{const d=dialog.current;d.showModal();return()=>{if(d.open)d.close();};},[]);
  useEffect(()=>{
    if(mode!=='live'||!key||report)return;
    const listener=e=>{if(e.origin!==window.location.origin||e.source!==frame.current?.contentWindow||e.data?.type!=='ulju-terrain')return;const {state,message,rows}=e.data;if(['ready','error','loading'].includes(state))setLive({state,message:String(message||''),rows});};
    window.addEventListener('message',listener);
    const timeout=setTimeout(()=>setLive(old=>old.state==='waiting'||old.state==='loading'?{state:'error',message:'3D 지도 또는 지형 조회 시간 초과. 인증키·도메인·네트워크를 확인하세요.'}:old),30000);
    return()=>{window.removeEventListener('message',listener);clearTimeout(timeout);};
  },[mode,key,revision,report]);
  function changeMode(next){setMode(next);setReport(false);if(next==='live'){setLive({state:'waiting',message:'3D 지도 및 지형 표본을 불러오는 중…'});setRevision(v=>v+1);}}
  const config=encodeURIComponent(JSON.stringify({key,lat:parcel.lat,lng:parcel.lng,points:transect(parcel)}));
  const frameSrc=`${import.meta.env.BASE_URL}terrain-vworld.html#${config}`;
  function printReport(){window.print();}
  const center=valid?liveRows[10].height:null;
  const relative=valid?center-(liveRows[0].height+liveRows[20].height)/2:null;
  return <dialog ref={dialog} className="ta-dialog" aria-labelledby="ta-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <header className="ta-header"><div><small>울주AI 불법성토 모니터링 · 프로일잘러의 업무 혁신 정책 연구단</small><h2 id="ta-title">{parcel.region} {parcel.name} · 지형 고도 분석</h2></div><button onClick={onClose} autoFocus>닫기 ×</button></header>
    <nav className="ta-tabs" aria-label="지형 분석 모드"><button aria-pressed={mode==='mock'&&!report} onClick={()=>changeMode('mock')}>모의 3D 성토 분석</button><button aria-pressed={mode==='live'&&!report} onClick={()=>changeMode('live')}>VWorld 3D · 실제 지형 조회</button><button aria-pressed={report} onClick={()=>setReport(true)}>높이 분석 보고서</button></nav>
    {report?<section className="ta-report"><h1>농지 지형 고저차 사전 검토보고서</h1><p>울주AI 불법성토 모니터링 | 프로일잘러의 업무 혁신 정책 연구단</p><p>대상: {parcel.region} {parcel.name} ({parcel.id}) · 시연 좌표 {parcel.lat.toFixed(6)}, {parcel.lng.toFixed(6)}</p><h3>모의 성토 시나리오 (실측 아님)</h3><dl><dt>기준 표고 가정</dt><dd>{scenario.base.toFixed(1)}m</dd><dt>평균 성토 높이 가정</dt><dd>{depth.toFixed(1)}m</dd><dt>변화 면적 가정</dt><dd>{area}㎡</dd><dt>단순 부피 추정</dt><dd>{volume(area,depth).toLocaleString('ko-KR')}㎥</dd></dl><Profile rows={rows}/>{valid&&<><h3>별도 VWorld 지형 표본 (시점·수직기준 미확인)</h3><p>중심 {center.toFixed(2)}m / 양 끝 평균 대비 {relative.toFixed(2)}m. 과거 대비 성토 높이가 아닙니다.</p></>}<p>검토 사항: 과거·현재 DEM의 취득 시기, 수직 기준, 해상도 및 정합성 확인. 지목·필지 및 인허가 원장 확인. 현장 측량 필요.</p><p>본 문서는 가상의 시연 자료이며 실제 성토 또는 위법 판단의 근거로 사용할 수 없습니다.</p><button className="ta-print" onClick={printReport}>인쇄 / PDF 저장</button></section>:<div className="ta-body"><main className="ta-main">{mode==='mock'?<><div className="ta-kicker">DEMO · 가상 입체 지형 분석</div><Model base={scenario.base} depth={depth} showAfter={after}/><div className="ta-toggle"><button aria-pressed={!after} onClick={()=>setAfter(false)}>성토 전 (가정)</button><button aria-pressed={after} onClick={()=>setAfter(true)}>성토 후 (가정)</button></div><h3>전후 지형 단면 비교</h3><Profile rows={rows}/><p className="ta-legend">녹색 점선: 가상 기준 지형 · 주황색: 가상 변화 후 지형</p></>:<><div className="ta-kicker">VWorld WebGL 3D · 현재 제공 지형 조회 시도</div>{key?<iframe key={revision} ref={frame} title="브이월드 3D 지형 지도" src={frameSrc} className="ta-map"/>:<p className="ta-error">VITE_VWORLD_API_KEY가 설정되지 않았습니다.</p>}<p role="status" className={live.state==='error'?'ta-error':'ta-legend'}>{key?live.message:'API 키 등록 후 다시 실행하세요.'}</p>{valid&&<><h3>동서 방향 지형 단면 (현재 제공 표본)</h3><Profile rows={liveRows} live/></>}</>}</main><aside className="ta-sidebar"><h3>{mode==='mock'?'가상 높이·성토량':'지형 표본 조회 결과'}</h3>{mode==='mock'?<><div className="ta-metrics"><div><small>기준 표고 (가정)</small><strong>{scenario.base.toFixed(1)}m</strong></div><div><small>대상 표고 (가정)</small><strong>{(scenario.base+depth).toFixed(1)}m</strong></div><div><small>평균 성토 높이 (가정)</small><strong>+{depth.toFixed(1)}m</strong></div><div><small>단순 성토량 (가정)</small><strong>{volume(area,depth).toLocaleString('ko-KR')}㎥</strong></div></div><label>평균 높이 {depth.toFixed(1)}m<input type="range" min="0" max="5" step=".1" value={depth} onChange={e=>setDepth(Number(e.target.value))}/></label><label>가정 변화 면적 (㎡)<input type="number" min="0" max="100000" value={area} onChange={e=>setArea(Math.max(0,Math.min(100000,Number(e.target.value)||0)))}/></label><p>부피 = 가정 면적 × 평균 높이. 균일한 두께를 가정한 단순 계산입니다.</p></>:<><div className="ta-metrics"><div><small>중심 지형 높이</small><strong>{valid?`${center.toFixed(2)}m`:'—'}</strong></div><div><small>양 끝 평균 대비</small><strong>{valid?`${relative>=0?'+':''}${relative.toFixed(2)}m`:'—'}</strong></div></div><p>중심과 동서 양 끝의 차이이며 과거 대비 성토 높이가 아닙니다. 데이터 기준면·취득 시점·정확도 미확인.</p><button onClick={()=>changeMode('live')} disabled={!key}>3D 지도 다시 조회</button><button onClick={()=>changeMode('mock')}>모의 분석으로 전환</button></>}<div className="ta-notice"><b>검토 필요</b><p>시연 좌표의 실제 농지·지번은 미검증입니다. 실제 성토량은 시기별 DEM 정합 및 현장 측량이 필요합니다. 위법 여부는 판단하지 않습니다.</p></div><button onClick={()=>setReport(true)}>높이 분석 보고서 · 인쇄 →</button></aside></div>}
  </dialog>;
}
