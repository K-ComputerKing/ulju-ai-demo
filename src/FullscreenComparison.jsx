import { useEffect, useRef, useState } from 'react';
import { getSatelliteImages } from './satelliteImages';
import NotifyOfficer from './NotifyOfficer';
import './FullscreenComparison.css';

// 카카오 연동 코드는 보존하고 발표 중에는 전송 UI만 숨깁니다.
const SHOW_KAKAO_NOTIFICATION = false;

const MODES = [
  { key: 'side', label: '나란히 비교', detail: '왼쪽 변화 전과 오른쪽 변화 후 영상을 동시에 확인합니다. 슬라이더 조작 없이 비교할 수 있습니다.' },
  { key: 'compare', label: '슬라이더 비교', detail: '슬라이더를 움직여 같은 구역의 변화를 확인합니다.' },
  { key: 'before', label: '01 변화 전', detail: '기준 영상의 농지 경작 상태를 확인합니다.' },
  { key: 'after', label: '02 변화 후', detail: '토양 노출 및 경작 패턴 변화가 발생했다고 가정합니다.' },
  { key: 'analysis', label: '03 AI 분석', detail: '가상의 변화 의심 영역을 시각적으로 강조한 예시입니다.' },
];

export default function FullscreenComparison({ parcel, onClose, onReport, initialMode = 'side' }) {
  const dialogRef = useRef(null);
  const [mode, setMode] = useState(initialMode);
  const [position, setPosition] = useState(50);
  const [mask, setMask] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const images = getSatelliteImages(parcel.id);
  const [videoAttempt, setVideoAttempt] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const isVideo = mode === 'analysis' && Boolean(images.video);
  function replayVideo() { setVideoFailed(false); setVideoEnded(false); setVideoAttempt(value => value + 1); }
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  function changeMode(key) { if (key === 'analysis') replayVideo(); setMode(key); }
  const isSide = mode === 'side';
  const isComparison = isSide || mode === 'compare';
  return (
    <dialog className="fs-compare" ref={dialogRef} aria-labelledby="fs-title" onCancel={event => { event.preventDefault(); if (notifyOpen) setNotifyOpen(false); else onClose(); }}>
      <header className="fs-header">
        <div><div className="fs-eyebrow">울주군 농지 모니터링 · DEMO / AI 생성 모의 영상</div><h2 id="fs-title">{parcel.region} · {parcel.name}</h2></div>
        <button type="button" autoFocus className="fs-close" onClick={onClose} aria-label="전체화면 닫기 및 상세정보 복귀">상세정보로 돌아가기 <span>×</span></button>
      </header>
      <div className="fs-main">
        <section className={`fs-visual${isSide ? ' fs-visual-side' : ''}`} aria-label="대형 항공영상 비교">
          {isVideo ? (
            <div className="fs-video-wrap" style={{'--image-ratio': images.width / images.height}}>
              <div className="fs-image-frame fs-video-frame">
                {videoFailed ? <img className="fs-photo" src={images.analysis} alt="변화 의심 영역을 표시한 모의 분석 이미지"/> : <video key={videoAttempt} className="fs-scan-video" src={images.video} poster={images.before} autoPlay muted playsInline controls preload="auto" onEnded={() => setVideoEnded(true)} onPlay={() => setVideoEnded(false)} onError={() => setVideoFailed(true)} aria-label="모의 AI 변화 탐지 시연 영상"/>}
                <span className="fs-video-demo">DEMO · 모의 분석</span>
              </div>
              <div className="fs-video-toolbar"><span role="status">{videoFailed ? '영상 재생 불가 · 정지 분석 이미지 표시' : videoEnded ? '모의 탐지 완료 · 현장 확인 필요' : 'AI 변화 탐지 시연 · 8.5초'}</span><button type="button" onClick={replayVideo}>↻ {videoFailed ? '다시 시도' : '다시 재생'}</button></div>
            </div>
          ) : isSide ? (
            <div className="fs-side-pair" style={{'--image-ratio': images.width / images.height}}>
              <figure className="fs-side-card">
                <figcaption><span className="fs-side-index">01</span><div><strong>변화 전</strong><small>기준 영상 · 정상 경작 상태</small></div></figcaption>
                <div className="fs-side-photo-frame">
                  <img className="fs-photo" src={images.before} alt="변화 전 모의 항공영상" draggable="false"/>
                  <span className="fs-watermark">DEMO · AI 생성 모의 영상</span>
                </div>
              </figure>
              <figure className="fs-side-card">
                <figcaption><span className="fs-side-index fs-side-index-after">02</span><div><strong>변화 후</strong><small>비교 영상 · 토양 노출 변화 가정</small></div></figcaption>
                <div className="fs-side-photo-frame">
                  <img className="fs-photo" src={images.after} alt="변화 후 모의 항공영상" draggable="false"/>
                  {mask && <svg className="fs-mask" viewBox={images.maskViewBox} preserveAspectRatio="none" aria-label="변화 의심 영역 모의 표시"><path d={images.maskPath} fill="#f13545" fillOpacity=".32" stroke="#ff404c" strokeWidth="4"/></svg>}
                  <span className="fs-watermark">DEMO · AI 생성 모의 영상</span>
                </div>
              </figure>
            </div>
          ) : <>
          <div className="fs-image-frame" style={{'--image-ratio': images.width / images.height}}>
            <img className="fs-photo" src={mode === 'compare' ? images.before : images[mode]} alt={mode === 'compare' ? '변화 전 모의 항공영상' : `${MODES.find(item => item.key === mode).label} 모의 항공영상`} draggable="false"/>
            {mode === 'compare' && <>
              <div className="fs-after" style={{clipPath: `inset(0 0 0 ${position}%)`}}>
                <img className="fs-photo" src={images.after} alt="변화 후 모의 항공영상" draggable="false"/>
                {mask && <svg className="fs-mask" viewBox={images.maskViewBox} preserveAspectRatio="none" aria-label="변화 의심 영역 모의 표시"><path d={images.maskPath} fill="#f13545" fillOpacity=".32" stroke="#ff404c" strokeWidth="4"/></svg>}
              </div>
              <div className="fs-divider" style={{left: `${position}%`}}><span>↔</span></div>
              <span className="fs-image-label fs-before-label">변화 전</span><span className="fs-image-label fs-after-label">변화 후</span>
              <input type="range" min="0" max="100" value={position} onChange={event => setPosition(Number(event.target.value))} className="fs-drag-range" aria-label="대형 전후 영상 비교 슬라이더"/>
            </>}
            {mode !== 'compare' && <span className="fs-image-label fs-before-label">{MODES.find(item => item.key === mode).label}</span>}
            <span className="fs-watermark">DEMO · AI 생성 모의 영상</span>
          </div>
          {mode === 'compare' && <div className="fs-range-row"><span>변화 후 확대</span><input type="range" min="0" max="100" value={position} onChange={event => setPosition(Number(event.target.value))} aria-label="비교 경계 위치"/><span>변화 전 확대</span></div>}
          </>}
        </section>
        <aside className="fs-sidebar">
          <div className="fs-side-kicker">시계열 영상 분석 시연</div>
          <h3>신고 전 변화 징후 확인</h3>
          <div className="fs-mode-buttons" role="group" aria-label="영상 분석 단계">
            {MODES.map(item => <button type="button" key={item.key} className={mode === item.key ? 'active' : ''} aria-pressed={mode === item.key} onClick={() => changeMode(item.key)}>{item.label}</button>)}
          </div>
          <p className="fs-description" aria-live="polite">{isVideo ? '기준 영상에서 변화 후 영상으로 전환하고, 스캔 및 변화영역 표시를 순서대로 시연합니다.' : MODES.find(item => item.key === mode).detail}</p>
          {isComparison && <label className="fs-mask-toggle"><input type="checkbox" checked={mask} onChange={event => setMask(event.target.checked)}/> 변화영역 오버레이</label>}
          <div className="fs-metrics"><div><span>모의 변화율</span><strong>{parcel.change}<small>%</small></strong></div><div><span>모의 변화면적</span><strong>{parcel.area}<small>㎡</small></strong></div></div>
          <div className="fs-notice"><strong>시연용 자료</strong><p>AI 생성 영상 및 가정 수치입니다. 실제 농지 오염·성토·위법 여부 또는 분석 결과를 나타내지 않습니다. 정밀 영상 정합과 실측 면적 산출은 미구현입니다.</p></div>
          {SHOW_KAKAO_NOTIFICATION && <button type="button" className="notify-launch" onClick={() => setNotifyOpen(true)}><span aria-hidden="true">●</span> 담당자에게 전송 <small>REST API</small></button>}
          {onReport && <button type="button" className="fs-return" style={{marginTop:0}} onClick={onReport}>점검보고서 PDF 보기 · 인쇄</button>}
          <button type="button" className="fs-return" onClick={onClose}>상세정보 및 점검관리로 이동 →</button>
        </aside>
      </div>
      {SHOW_KAKAO_NOTIFICATION && notifyOpen && <NotifyOfficer parcel={parcel} onClose={() => setNotifyOpen(false)}/>}
      <footer className="fs-footer">위성·항공영상 비교 → 변화 후보 발굴 → 신고·허가 정보 대조 → 담당자 확인 <span>Esc · 전체화면 닫기</span></footer>
    </dialog>
  );
}
