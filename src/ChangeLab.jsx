import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {getSatelliteImages} from './satelliteImages'
import './ChangeLab.css'

function Panel({close}){
  const dialog=useRef(null), job=useRef(null)
  const [source,setSource]=useState('DEMO-SN-01')
  const [files,setFiles]=useState([])
  const [result,setResult]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [gsd,setGsd]=useState('')
  const [view,setView]=useState(0)
  const [remote,setRemote]=useState(false)
  const count=source?2:files.length
  useEffect(()=>{
    dialog.current.showModal()
    return ()=>{job.current?.terminate()}
  },[])
  useEffect(()=>()=>result?.urls.forEach(url=>URL.revokeObjectURL(url)),[result])
  function clear(){setResult(null);setError('')}
  async function run(e){
    e.preventDefault()
    clear()
    const form=new FormData(e.currentTarget)
    const worker=remote?null:new Worker(new URL('./compare.worker.js',import.meta.url),{type:'module'})
    job.current=worker
    setBusy(true)
    function done(message){
      worker?.terminate()
      setBusy(false)
      setError(message||'')
    }
    try{
      let inputs=files
      if(source){
        const pair=getSatelliteImages(source)
        inputs=await Promise.all([pair.before,pair.after].map(async url=>{
          const response=await fetch(url)
          if(!response.ok)throw Error('시연 영상 로드 실패')
          return response.blob()
        }))
      }
      if(remote){
        inputs.forEach(file=>form.append('images',file))
        const response=await fetch('/api/analysis/detect',{method:'POST',headers:{'X-Analysis-Password':e.target.elements.operator.value},body:form})
        if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Node 서버 연결을 확인하세요.')
        const {png,detail,...data}=await response.json()
        if(!response.ok)throw Error(detail||'분석 실패')
        const blob=new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'})
        setResult({...data,urls:[...inputs,blob].map(b=>URL.createObjectURL(b))})
        setView(inputs.length)
        done()
        return
      }
      worker.onerror=()=>done('분석 실패 · 최신 Chrome 또는 Edge에서 작은 영상으로 시도하세요.')
      worker.onmessage=({data})=>{
        done(data.error)
        if(data.error)return
        setResult({...data,urls:[...inputs,data.blob].map(b=>URL.createObjectURL(b))})
        setView(inputs.length)
      }
      worker.postMessage({files:inputs,threshold:+form.get('threshold'),minimum:+form.get('minimum'),span:+form.get('span')})
    }catch(err){done(err.message)}
  }
  const scale=!source&&Number(gsd)>0?Number(gsd)**2:0
  function csv(){
    const rows=result.rows.map((r,i)=>[i+1,r.left,r.top,r.width,r.height,r.pixels,scale?(r.pixels*scale).toFixed(3):''].join(','))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(['\ufeff번호,x,y,너비_px,높이_px,변화_px,추정면적_m2\n',rows.join('\n')],{type:'text/csv'}))
    a.download='changes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  return <dialog ref={dialog} className="changeLab" onCancel={close}>
    <header><strong>시계열 변화 탐지</strong><button onClick={close}>닫기 ×</button></header>
    <div className="clGrid">
      <form onSubmit={run} onChange={clear}>
        <fieldset disabled={busy}>
          <label>비교 자료<select value={source} onChange={e=>{setSource(e.target.value);setFiles([]);setGsd('')}}>
            <option value="DEMO-SN-01">삼남읍 · 모의 영상</option>
            <option value="DEMO-OY-01">온양읍 · 모의 영상</option>
            <option value="">내 영상 · 2~8장</option>
          </select></label>
          {!source&&<><input type="file" accept="image/png,image/jpeg,image/webp" multiple required onChange={e=>setFiles(Array.from(e.target.files).sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true})))}/>
          <small>PNG, JPG, WebP · 각 400만 화소 이하. 촬영일을 파일명 앞에 YYYYMMDD로 넣으세요. 동일 위치·축척으로 정렬된 영상만 사용하세요.</small>
          {files.slice(0,8).map((f,i)=><small key={i}>T{i+1} · {f.name}</small>)}
          <label>지상 해상도 (m/px, 선택)<input type="number" min="0.0001" step="any" value={gsd} onChange={e=>setGsd(e.target.value)} placeholder="비워두면 픽셀만 집계"/></label></>}
          <label>색 차이 기준 (1~255)<input required name="threshold" type="number" min="1" max="255" defaultValue="45"/></label>
          <label>최소 연결 면적 (px)<input required name="minimum" type="number" min="1" max="4000000" defaultValue="300"/></label>
          <label>최근 연속 변화 시점 수<select name="span" key={count}>{Array.from({length:Math.max(1,Math.min(8,count)-1)},(_,i)=><option key={i}>{i+1}</option>)}</select></label>
          <label style={{display:'block'}}><input type="checkbox" style={{width:'auto'}} checked={remote} onChange={e=>setRemote(e.target.checked)}/> Python 서버에서 분석</label>
          {remote&&<><small>선택한 영상이 웹 서버와 분석 서버로 전송됩니다. 요청 전체 24 MiB 이하.</small><label>분석 비밀번호<input id="operator" type="password" autoComplete="off" required/></label></>}
          <button disabled={count<2||count>8} className="clRun">{busy?'계산 중…':'변화 탐지 실행'}</button>
          <small>{!remote&&'내 영상은 브라우저에서만 처리합니다.'} 창을 닫으면 결과가 사라집니다.</small>
        </fieldset>
      </form>
      <section aria-live="polite">
        {error?<p role="alert">{error}</p>:result?<><nav>{result.urls.map((url,i)=><button key={url} aria-pressed={view===i} onClick={()=>setView(i)}>{i===count?'변화 표시':i===0?'T1 기준':'T'+(i+1)}</button>)}</nav>
        <img src={result.urls[view]} alt="선택한 시점 또는 변화 표시 영상"/>
        <strong>{result.rows.length.toLocaleString()}개 구역 · {result.total.toLocaleString()} px · {(100*result.total/result.valid).toFixed(2)}% {scale>0&&' · 약 '+(result.total*scale).toFixed(1)+' ㎡'}</strong>
        <p>빨간색은 기준 대비 변화입니다. 비율은 전체 영상의 공통 유효 픽셀 기준입니다. {source?'시연용 합성 영상으로 계산한 값입니다.':'위치 오차나 작물 수확도 변화로 검출됩니다.'}</p>
        <nav><a href={result.urls[count]} download="changes.png">변화 PNG ↓</a><button onClick={csv}>구역 CSV ↓</button></nav></>:<div className="clIntro"><strong>{busy?'영상을 비교하고 있습니다':'같은 장소, 다른 시점'}</strong><p>첫 영상과 이후 영상의 RGB 차이를 계산합니다. 색 차이 기준을 낮추면 미세한 변화도 잡힙니다.</p><p>성토·건축·산림 훼손 등을 검토할 때 참고하세요. 원인과 위법 여부는 별도 확인이 필요합니다.</p></div>}
      </section>
    </div>
  </dialog>
}
export default function ChangeLab(){
  const [open,setOpen]=useState(false)
  return <><button className="clOpen" onClick={()=>setOpen(true)}>변화 탐지</button>{open&&createPortal(<Panel close={()=>setOpen(false)}/>,document.body)}</>
}
