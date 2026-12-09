import { useEffect, useRef, useState } from 'react';
import './InspectionReport.css';

const REPORTS = {'DEMO-SN-01':'samnam','DEMO-OY-01':'onyang'};
export default function InspectionReport({parcelId,onClose}) {
  const dialogRef = useRef(null);
  const printRef = useRef(null);
  const [ready,setReady] = useState(false);
  const name = REPORTS[parcelId];
  const base = `${import.meta.env.BASE_URL}demo-reports/${name}`;
  useEffect(()=>{
    const d=dialogRef.current;
    if(!d.open)d.showModal();
    return ()=>{if(d.open)d.close();};
  },[]);
  function printReport(){
    const frame=printRef.current?.contentWindow;
    if(!ready||!frame)return;
    try {frame.focus();frame.print();} catch {window.open(`${base}.html`,'_blank','noopener,noreferrer');}
  }
  return <dialog className="inspection-pdf" ref={dialogRef} aria-labelledby="inspection-pdf-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <header className="inspection-toolbar"><div><small>울주AI 불법성토 모니터링 · 모의 시연</small><h2 id="inspection-pdf-title">현장점검 사전 검토보고서</h2></div><div className="inspection-actions">
      <button type="button" className="inspection-print" disabled={!ready} onClick={printReport}>인쇄 / PDF 저장</button>
      <a href={`${base}.pdf`} target="_blank" rel="noopener noreferrer">PDF 새 탭</a>
      <a href={`${base}.pdf`} download>PDF 다운로드</a>
      <button type="button" onClick={onClose} aria-label="보고서 닫기">닫기 ×</button>
    </div></header>
    <div className="inspection-hint">A4 인쇄용 모의 보고서 · PDF가 표시되지 않으면 PDF 새 탭 또는 다운로드를 이용하세요.</div>
    <iframe className="inspection-preview" title="현장점검 보고서 PDF" src={`${base}.pdf#view=FitH`}/>
    <iframe className="inspection-print-frame" ref={printRef} title="인쇄용 보고서" tabIndex={-1} aria-hidden="true" src={`${base}.html`} onLoad={()=>setReady(true)}/>
  </dialog>;
}
