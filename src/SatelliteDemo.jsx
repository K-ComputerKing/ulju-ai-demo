import { useState } from 'react';

import { getSatelliteImages } from './satelliteImages';

const STAGES = [
  { key: 'before', label: '변화 전', title: '정상 경작 상태', detail: '기준 영상에서 농지의 식생과 경작 패턴을 확인합니다.' },
  { key: 'after', label: '변화 후', title: '초기 변화 징후', detail: '일부 농지의 토양 노출과 경작 패턴 변화가 발생했다고 가정합니다.' },
  { key: 'analysis', label: 'AI 분석', title: '변화 의심 영역 표시', detail: '붉은 영역은 변화 탐지 기능을 설명하기 위한 모의 오버레이입니다.' },
];

export default function SatelliteDemo({ parcel, onNext }) {
  const [stage, setStage] = useState(0);
  const current = STAGES[stage];
  const images = getSatelliteImages(parcel.id);
  return (
    <section className="satellite-demo" aria-label="가상 시계열 항공영상 시연">
      <div className="compare-title-row"><strong>로드뷰형 현장 시점 시연</strong><span className="soft-tag">2D 항공영상</span></div>
      <div className="satellite-steps" role="group" aria-label="영상 단계 선택">
        {STAGES.map((item, index) => <button key={item.key} type="button" aria-pressed={stage === index} className={stage === index ? 'active' : ''} onClick={() => setStage(index)}><span>0{index + 1}</span>{item.label}</button>)}
      </div>
      <div className="satellite-image-frame" style={{aspectRatio: `${images.width}/${images.height}`}}>
        <img src={images[current.key]} alt={`${current.title} · AI 생성 모의 항공영상`} />
        <div className="satellite-image-tag">{current.title}</div>
        <div className="satellite-watermark">DEMO · AI 생성 모의 영상</div>
      </div>
      <div className="satellite-caption" aria-live="polite"><strong>{current.title}</strong><span>{current.detail}</span></div>
      {stage === 2 && <div className="satellite-metrics"><div><span>가정 변화율</span><strong>{parcel.change}%</strong></div><div><span>가정 변화면적</span><strong>{parcel.area} ㎡</strong></div></div>}
      <div className="satellite-nav"><button type="button" disabled={stage === 0} onClick={() => setStage(v => v - 1)}>← 이전</button><span>{stage + 1} / {STAGES.length}</span><button type="button" onClick={() => stage === 2 ? onNext() : setStage(v => v + 1)}>{stage === 2 ? '영상 비교 →' : '다음 →'}</button></div>
      <p className="sample-description">지도 화면을 참고해 생성한 가상 영상입니다. 실제 위치·촬영시점·영상 정합·탐지 수치 및 위법 여부는 검증되지 않았습니다.</p>
      <button className="action-primary" onClick={onNext}>전후영상 비교 시연 <span style={{marginLeft:'auto'}}>→</span></button>
    </section>
  );
}
