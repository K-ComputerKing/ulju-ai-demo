import ChangeLab from "./ChangeLab";
import { useEffect, useMemo, useRef, useState } from 'react';
import RealMap from './RealMap';
import RoadViewDemo from './RoadViewDemo';
import SatelliteDemo from './SatelliteDemo';
import { getSatelliteImages } from './satelliteImages';
import FullscreenComparison from './FullscreenComparison';
import NotifyOfficer from './NotifyOfficer';
import InspectionReport from './InspectionReport';
import './App.css';
import './AIWorkspace.css';
import { interpretCommand } from './aiCommands';
import { summarize, timeline, inspectionRoute } from './demoAnalytics';
import AnalyticsCard from './AnalyticsCard';
import TerrainAnalysis from './TerrainAnalysis';

// 좌표는 첨부 농업진흥지역 자료(2026-11, 울주군 31710) 내부의 모의 시연점입니다.
// 읍·면 명칭은 기존 시연용 분류이며 실제 읍·면·농지·지번 및 탐지 결과는 미검증입니다.
// 12개 읍·면 전반에 표시하는 30개 가상 후보 중 2개만 상세 시연 대상으로 구분합니다.
const SAMPLE_PARCELS = [
  { id: 'DEMO-SN-01', region: '삼남읍', name: '대표 사례 A', lat: 35.547667, lng: 129.111569, risk: '높음', riskKey: 'high', change: 34.8, area: 420, permit: '행정자료 미연계', complaint: '모의 민원 1건', status: '미배정', featured: true, note: '식생 감소와 토양 노출이 증가했다고 가정한 시연 사례입니다. 영상 변화는 확인 대상의 후보 신호이며 성토 여부를 의미하지 않습니다.' },
  { id: 'DEMO-SN-02', region: '삼남읍', name: '가상 변화 후보 02', lat: 35.544459, lng: 129.117170, risk: '보통', riskKey: 'medium', change: 19.2, area: 275, permit: '행정자료 미연계', complaint: '없음', status: '점검 예정', note: '경작 활동이나 수확으로 인한 변화일 수 있는 가상 사례입니다.' },
  { id: 'DEMO-SN-03', region: '삼남읍', name: '가상 변화 후보 03', lat: 35.573609, lng: 129.126139, risk: '낮음', riskKey: 'low', change: 8.7, area: 98, permit: '행정자료 미연계', complaint: '없음', status: '점검 완료', note: '토양 색상 변화가 소규모로 나타났다고 가정한 가상 사례입니다.' },
  { id: 'DEMO-OY-01', region: '온양읍', name: '대표 사례 B', lat: 35.418913, lng: 129.283466, risk: '높음', riskKey: 'high', change: 41.3, area: 510, permit: '행정자료 미연계', complaint: '모의 민원 1건', status: '미배정', featured: true, note: '넓은 면적의 토지피복 변화가 나타났다고 가정한 시연 사례입니다. 위법 여부와 성토 높이는 현장조사로 확인해야 합니다.' },
  { id: 'DEMO-OY-02', region: '온양읍', name: '가상 변화 후보 05', lat: 35.417068, lng: 129.284405, risk: '보통', riskKey: 'medium', change: 22.1, area: 305, permit: '행정자료 미연계', complaint: '없음', status: '점검 예정', note: '농지 정비와 구별이 필요한 가상 사례입니다.' },
  { id: 'DEMO-OY-03', region: '온양읍', name: '가상 변화 후보 06', lat: 35.414515, lng: 129.289411, risk: '낮음', riskKey: 'low', change: 11.4, area: 140, permit: '행정자료 미연계', complaint: '없음', status: '미배정', note: '표면 색상 변화만 관찰되는 가상 사례입니다.' },
];

// 울주군 농업진흥지역 자료 내부의 시각화용 좌표 (읍·면 분류·실제 농지·지번 미검증).
const EXTRA_DEMO_POINTS = [
  ['범서읍', 35.558623, 129.189273, 'high'], ['범서읍', 35.556663, 129.188789, 'medium'], ['범서읍', 35.634228, 129.230874, 'low'],
  ['언양읍', 35.581533, 129.133159, 'medium'], ['언양읍', 35.573936, 129.136526, 'high'], ['언양읍', 35.600337, 129.145203, 'low'],
  ['온산읍', 35.414341, 129.306229, 'high'], ['온산읍', 35.412033, 129.309325, 'medium'], ['온산읍', 35.419085, 129.295153, 'low'],
  ['청량읍', 35.476176, 129.237619, 'medium'], ['청량읍', 35.471858, 129.240114, 'high'], ['청량읍', 35.477018, 129.235402, 'low'],
  ['웅촌면', 35.466742, 129.214699, 'medium'], ['웅촌면', 35.440573, 129.230656, 'high'],
  ['서생면', 35.405165, 129.307125, 'high'], ['서생면', 35.405869, 129.304839, 'low'],
  ['상북면', 35.601056, 129.070602, 'high'], ['상북면', 35.616303, 129.116575, 'medium'],
  ['두동면', 35.671573, 129.208448, 'medium'], ['두동면', 35.677862, 129.179443, 'low'],
  ['두서면', 35.638284, 129.118177, 'high'], ['두서면', 35.671569, 129.084846, 'medium'],
  ['삼동면', 35.521213, 129.173986, 'high'], ['삼동면', 35.513027, 129.155246, 'low'],
];

const RISK_NAMES = { high: '높음', medium: '보통', low: '낮음' };
EXTRA_DEMO_POINTS.forEach(([region, lat, lng, riskKey], index) => {
  const seq = index + 7;
  const change = Number((riskKey === 'high' ? 28 + (seq % 6) * 2.4 : riskKey === 'medium' ? 16 + (seq % 5) * 2.1 : 6 + (seq % 4) * 1.9).toFixed(1));
  SAMPLE_PARCELS.push({
    id: `DEMO-UL-${String(seq).padStart(2, '0')}`, region, name: `가상 변화 후보 ${String(seq).padStart(2, '0')}`,
    lat, lng, risk: RISK_NAMES[riskKey], riskKey, change, area: 100 + (seq * 43) % 490,
    permit: '행정자료 미연계', complaint: '모의 이력 없음', status: seq % 3 === 0 ? '점검 예정' : '미배정',
    note: '토지피복 변화가 관찰되었다고 가정한 시각화용 자료입니다. 실제 조사 결과가 아닙니다.',
  });
});


const priorityOrder = { high: 0, medium: 1, low: 2 };

function Icon({ name, size = 18, ...props }) {
  const shapes = {
    map: <><polygon points="3,6 9,3 15,6 21,3 21,18 15,21 9,18 3,21"/><path d="M9 3v15M15 6v15"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    layers: <><path d="m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5m-18 5 9 5 9-5"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    filter: <><path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="9" cy="7" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/></>,
    chart: <><path d="M4 20V10m6 10V4m6 16v-7m4 7v-4"/></>,
    check: <path d="m5 12 5 5L20 7"/>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
    close: <path d="M5 5l14 14M19 5 5 19"/>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/></>,
    spark: <><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/></>,
    help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.5 5-5 2.5 2.5-5Z"/></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 4 3 3-4 4 6"/></>,
    clipboard: <><rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h6"/></>,
    warning: <><path d="m10.3 3.5-8.4 15a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3l-8.4-15a2 2 0 0 0-3.4 0Z"/><path d="M12 9v5m0 3h.01"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{shapes[name] || shapes.info}</svg>;
}

function RiskPill({ parcel }) { return <span className={`risk-pill ${parcel.riskKey}`}><span className="risk-dot"/>{parcel.risk}</span>; }

function Landscape({ after = false }) {
  // 동일 구도의 가상 농지 도식. 항공영상/실제 분석 결과가 아닙니다.
  return (
    <svg className="field-illustration" viewBox="0 0 520 295" preserveAspectRatio="xMidYMid slice" role="img" aria-label={after ? '변화 후 가상 농지 도식' : '변화 전 가상 농지 도식'}>
      <rect width="520" height="295" fill="#8da58c" />
      <path d="M-20 18 170-16l52 142L30 169Z" fill="#769865"/>
      <path d="M215-30 385 5l-24 149-145-28Z" fill="#b7b78a"/>
      <path d="M385 5 547 6v150l-186-2Z" fill="#789e78"/>
      <path d="M-20 187 182 155l34 165-240 5Z" fill="#bbc69a"/>
      <path d="M218 153 359 172l-21 146-122-2Z" fill={after ? '#b78b5c' : '#78a075'}/>
      <path d="M357 175 530 168v160H337Z" fill="#9eaa7c"/>
      <path d="M0 178 550 150" stroke="#d5cfc1" strokeWidth="23" opacity=".9" />
      <path d="M197-25 216 310" stroke="#d6cfbe" strokeWidth="16" />
      <path d="M370-30 340 320" stroke="#f1e9d4" strokeWidth="8"/>
      <g stroke="#d8ddb4" strokeWidth="2" opacity=".6">
        <path d="M15 35l181-31M10 55l189-28M5 76l198-27M0 97l203-27M0 118l205-25M0 139l204-25"/>
        <path d="M230 5l140 27M228 21l140 27M226 38l140 27M225 56l140 27M224 72l139 27M222 88l139 27"/>
        <path d="M382 28h148M382 43h148M382 58h148M382 73h148M382 88h148M382 103h148"/>
      </g>
      {after ? (
        <g>
          <path d="m232 191 100 8-14 91-82-2Z" fill="#bd9265" stroke="#96734e" strokeWidth="3" />
          <path d="M240 220 311 228M241 242l67 8M240 264l65 3" stroke="#d7ad7c" strokeWidth="6" opacity=".75" />
          <path d="M259 206 298 208" stroke="#dfc4a0" strokeWidth="10" opacity=".8"/>
        </g>
      ) : (
        <g stroke="#b9cba0" strokeWidth="3" opacity=".8">
          <path d="M240 186l-12 99M256 185l-10 103M274 189l-10 98M291 190l-8 96M310 194l-6 93"/>
        </g>
      )}
      <g fill="none" stroke="#f9f7ed" strokeWidth="3" opacity=".85"><path d="M214 153 359 172l-21 146-122-2Z"/></g>
    </svg>
  );
}

function CompareField({ parcel }) {
  const [position, setPosition] = useState(49);
  const [showMask, setShowMask] = useState(false);
  const images = getSatelliteImages(parcel.id);
  const isSatellite = Boolean(images);
  return (
    <div className="compare-widget">
      <div className="compare-title-row"><strong>전·후 영상 비교 시연</strong><span className="soft-tag">{isSatellite ? 'AI 생성 모의 영상' : '가상 영상 도식'}</span></div>
      <div className={`compare-frame${isSatellite ? ' satellite-compare-frame' : ''}`} style={images ? {aspectRatio: `${images.width}/${images.height}`} : undefined}>
        <div className="compare-base">{isSatellite ? <img src={images.before} alt="변화 전 AI 생성 영상"/> : <Landscape after={false}/>}</div>
        <div className="compare-after" style={{ clipPath: `inset(0 0 0 ${position}%)` }}>{isSatellite ? <img src={images.after} alt="변화 후 AI 생성 영상"/> : <Landscape after={true}/>}</div>
        {showMask && <div className="compare-mask" style={{ clipPath: `inset(0 0 0 ${position}%)` }}>{isSatellite ? <svg viewBox={images.maskViewBox} preserveAspectRatio="none" aria-label="모의 변화영역"><path d={images.maskPath} fill="#fa3544" fillOpacity=".34" stroke="#ff4248" strokeWidth="4"/></svg> : <svg viewBox="0 0 520 295" preserveAspectRatio="xMidYMid slice"><path d="m232 191 100 8-14 91-82-2Z" fill="#fb3b44" fillOpacity=".35" stroke="#f12f3c" strokeWidth="5" strokeDasharray="8 5"/></svg>}</div>}
        <div className="compare-divider" style={{ left: `${position}%` }}><span>↔</span></div>
        <span className="compare-label before">변화 전</span><span className="compare-label after">변화 후</span>
        <input className="compare-range" type="range" min="0" max="100" value={position} onChange={e => setPosition(Number(e.target.value))} aria-label="전후 영상 비교 슬라이더" />
      </div>
      <div className="compare-actions"><span>슬라이더를 움직여 비교해 보세요</span><label className="check-control"><input type="checkbox" checked={showMask} onChange={e => setShowMask(e.target.checked)}/> 변화영역 표시</label></div>
      <p className="sample-description">{parcel.name}의 예시 화면입니다. 실제 스카이뷰 원본이나 AI 탐지 결과가 아닙니다. 생성 영상 간 정밀 정합은 보장되지 않습니다.</p>
    </div>
  );
}

function ParcelDetail({ parcel, onClose, onStatusUpdate, status, onOpenGuide, onFullscreen, onReport, initialTab = 'road' }) {
  const [tab, setTab] = useState(initialTab);
  return (
    <aside className="detail-drawer" aria-label="가상 필지 상세정보">
      <div className="drawer-heading"><div><span className="drawer-eyebrow">★ 대표 상세 시연 · 가상 사례</span><h2>{parcel.region} {parcel.name}</h2><span className="parcel-code">{parcel.id}</span></div><button className="icon-button" onClick={onClose} aria-label="상세정보 닫기"><Icon name="close" size={20}/></button></div>
      <div className="drawer-scroll">
        <div className="drawer-status"><RiskPill parcel={parcel}/><span className="status-chip">{status}</span><span className="data-note">촬영영상 아님 · 모의 수치</span></div>
        <div className="detail-stats"><div><span>토지피복 변화율</span><strong>{parcel.change}%</strong></div><div><span>변화 추정면적</span><strong>{parcel.area}<small>㎡</small></strong></div></div>
        <div className="tab-group feature-tabs" role="tablist" aria-label="대표 상세 시연 화면">
          <button role="tab" aria-selected={tab === 'road'} className={tab === 'road' ? 'selected' : ''} onClick={() => setTab('road')}><Icon name="compass" size={15}/> 현장뷰</button>
          <button role="tab" aria-selected={tab === 'compare'} className={tab === 'compare' ? 'selected' : ''} onClick={() => setTab('compare')}><Icon name="image" size={15}/> 영상 비교</button>
          <button role="tab" aria-selected={tab === 'analysis'} className={tab === 'analysis' ? 'selected' : ''} onClick={() => setTab('analysis')}><Icon name="spark" size={15}/> AI 요약</button>
          <button role="tab" aria-selected={tab === 'checklist'} className={tab === 'checklist' ? 'selected' : ''} onClick={() => setTab('checklist')}><Icon name="clipboard" size={15}/> 점검관리</button>
        </div>
        <button className="action-secondary fullscreen-open" onClick={onFullscreen}>⛶ 전체화면 영상 비교</button>
        {tab === 'road' && (getSatelliteImages(parcel.id) ? <SatelliteDemo key={parcel.id} parcel={parcel} onNext={() => setTab('compare')}/> : <RoadViewDemo key={parcel.id} parcel={parcel} onNext={() => setTab('compare')}/>)}
        {tab === 'compare' && <><CompareField key={parcel.id} parcel={parcel}/><div className="detail-data"><div><span>신고·허가 정보</span><b>{parcel.permit}</b></div><div><span>민원 이력</span><b>{parcel.complaint}</b></div></div><button className="action-primary" onClick={() => setTab('analysis')}><Icon name="spark" size={17}/> 모의 AI 분석 결과 보기 <Icon name="arrow" size={17}/></button></>}
        {tab === 'analysis' && <div className="content-panel"><div className="content-head"><Icon name="spark" size={18}/><b>사전 작성된 AI 요약 예시</b></div><p>{parcel.note}</p><ul><li>전·후영상 촬영 시점 및 동일 위치 여부 검토</li><li>신고·허가 이력과 현장 상황 대조</li><li>수확·경작·계절 변화에 따른 오탐 가능성 확인</li></ul><div className="inline-notice"><Icon name="info" size={16}/> 실제 생성형 AI를 호출하지 않은 시연 응답입니다.</div><button className="action-primary" onClick={onReport}><Icon name="file" size={17}/> 점검보고서 PDF 보기 <Icon name="arrow" size={17}/></button></div>}
        {tab === 'checklist' && <div className="content-panel"><div className="content-head"><Icon name="clipboard" size={18}/><b>현장 확인 체크리스트</b></div><ul className="checklist"><li>영상의 촬영일과 위치 정합 여부 확인</li><li>농지개량 신고·허가 이력 조회</li><li>수확·경작 등 정상적 변화 여부 확인</li><li>필요 시 현장 방문 및 높이 측량</li></ul><div className="status-row"><span>점검 상태</span><strong>{status}</strong></div><button className="action-secondary" onClick={onStatusUpdate}><Icon name="check" size={17}/> 시연용 상태 변경</button><button className="action-primary" onClick={onReport}><Icon name="file" size={17}/> 점검보고서 PDF 보기 및 인쇄 <Icon name="arrow" size={17}/></button></div>}
        <div className="drawer-footer"><Icon name="warning" size={17}/><p><strong>주의:</strong> 2D 영상만으로 성토 높이·토사 성분·위법 여부는 확정할 수 없습니다. 최종 확인은 공무원이 수행합니다.</p></div>
        <button className="text-link" onClick={onOpenGuide}><Icon name="help" size={15}/> 시연용 기능과 실제 연계의 차이 보기</button>
      </div>
    </aside>
  );
}

function SpotSummary({ parcel, onClose, onShowcase }) {
  return (
    <aside className="detail-drawer summary-drawer" aria-label="일반 가상 핫스팟 요약">
      <div className="drawer-heading"><div><span className="drawer-eyebrow">일반 가상 핫스팟 · 기본 정보</span><h2>{parcel.region} {parcel.name}</h2><span className="parcel-code">{parcel.id}</span></div><button className="icon-button" onClick={onClose} aria-label="요약 닫기"><Icon name="close" size={20}/></button></div>
      <div className="drawer-scroll">
        <div className="drawer-status"><RiskPill parcel={parcel}/><span className="status-chip">전역 현황용</span><span className="data-note">실제 탐지 결과 아님</span></div>
        <div className="summary-banner"><Icon name="map" size={21}/><div><strong>가상 후보지 간단 조회</strong><p>지도 분포를 보여주기 위한 시연 데이터입니다. 이 지역에는 현장뷰·영상 비교·AI 보고서 기능을 구현하지 않았습니다.</p></div></div>
        <div className="detail-stats"><div><span>가정한 토지피복 변화율</span><strong>{parcel.change}%</strong></div><div><span>가정한 변화면적</span><strong>{parcel.area}<small>㎡</small></strong></div></div>
        <div className="content-panel"><div className="content-head"><Icon name="info" size={18}/><b>모의 조회 결과</b></div><p>{parcel.note}</p><p>인허가·민원 시스템 및 실제 영상 데이터와 연계되어 있지 않으며, 지도의 점 위치는 지번을 가리키지 않습니다.</p></div>
        <div className="summary-next"><span>대표 상세 시연 보기</span><p>아래 두 사례에서 로드뷰형 현장 시점, 전후 비교, AI 요약과 보고서 초안을 체험할 수 있습니다.</p>
          <div className="summary-quick-actions"><button onClick={() => onShowcase('DEMO-SN-01')}>삼남읍 대표 A →</button><button onClick={() => onShowcase('DEMO-OY-01')}>온양읍 대표 B →</button></div>
        </div>
        <div className="drawer-footer"><Icon name="warning" size={17}/><p>핫스팟 분포 및 수치는 예시이며, 불법 성토 여부는 판정할 수 없습니다.</p></div>
      </div>
    </aside>
  );
}

const SUGGESTIONS = ['울주군 불법성토 의심지역을 보여줘', '삼남읍을 보여줘', '오늘의 농지 모니터링 브리핑'];
const EXTRA_SUGGESTIONS = ['온양읍을 보여줘','울주군 위험도별 분류','울주군 읍면별 통계 분석','삼남읍 시계열 변화 추적','삼남읍 신고·허가 정보 교차 검증','울주군 현장점검 동선 추천','울주군 농지 변화 히트맵','오늘의 농지 모니터링 브리핑','삼남읍 고도 분석','3D 지도로 보여줘','지형 단면도를 보여줘','성토량을 추정해 줘','높이 분석 보고서를 출력해 줘'];
const initialFilter = {region:'전체',risk:'전체',mapMode:'cluster',baseLayer:import.meta.env.VITE_VWORLD_API_KEY ? 'satellite' : 'street'};

export default function App() {
  const [filter,setFilter] = useState(initialFilter);
  const [chatHidden,setChatHidden] = useState(false);
  const [chatDock,setChatDock] = useState('left');
  const [chatPosition,setChatPosition] = useState(null);
  const layoutRef = useRef(null);
  const chatRef = useRef(null);
  const dragRef = useRef(null);
  const [route,setRoute] = useState(null);
  const [mapRevision,setMapRevision] = useState(0);
  const [revealed,setRevealed] = useState(false);
  const [selectedId,setSelectedId] = useState(null);
  const [detailOpen,setDetailOpen] = useState(false);
  const [notification,setNotification] = useState(null);
  const [fullscreen,setFullscreen] = useState(null);
  const [reportId,setReportId] = useState(null);
  const [terrain,setTerrain] = useState(null);
  const [detailTab,setDetailTab] = useState('road');
  const [detailVersion,setDetailVersion] = useState(0);
  const [statusOverrides,setStatusOverrides] = useState({});
  const [messages,setMessages] = useState([]);
  const [prompt,setPrompt] = useState('');
  const [phase,setPhase] = useState('');
  const [showGuide,setShowGuide] = useState(false);
  const [showList,setShowList] = useState(false);
  const [message,setMessage] = useState('');
  const timers = useRef([]);
  const chatEnd = useRef(null);
  const key = import.meta.env.VITE_VWORLD_API_KEY;
  const active = messages.length > 0 || revealed;
  const visibleParcels = useMemo(() => revealed ? SAMPLE_PARCELS.filter(p =>
    (filter.region === '전체' || p.region === filter.region) && (filter.risk === '전체' || p.risk === filter.risk)
  ).sort((a,b)=>priorityOrder[a.riskKey]-priorityOrder[b.riskKey]) : [], [revealed,filter.region,filter.risk]);
  const selected = SAMPLE_PARCELS.find(p=>p.id===selectedId) || null;
  const mapParcels = route ? route.stops : visibleParcels;
  const highCount = mapParcels.filter(p=>p.riskKey==='high').length;
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current=[]; };
  const later = (fn,ms) => { timers.current.push(setTimeout(fn,ms)); };
  useEffect(()=>()=>{timers.current.forEach(clearTimeout);},[]);
  useEffect(()=>{chatEnd.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[messages,phase,chatHidden]);

  function addMessage(text,extra={}) { setMessages(old=>[...old,{role:'assistant',text,...extra}]); }
  function reset() {
    setChatHidden(false);setChatDock('left');setChatPosition(null);
    clearTimers(); setRoute(null); setMapRevision(v=>v+1); setFilter(initialFilter); setRevealed(false); setSelectedId(null); setDetailOpen(false); setFullscreen(null);
    setNotification(null); setReportId(null); setTerrain(null); setMessages([]); setPrompt(''); setPhase(''); setShowList(false); setMessage('');
  }
  function openParcel(id, view='side', report=false) {
    const p=SAMPLE_PARCELS.find(item=>item.id===id);
    if(!p)return;
    setRoute(null);setRevealed(true);setSelectedId(id);setDetailTab(report?'checklist':'road');setDetailVersion(v=>v+1);
    setDetailOpen(!p.featured || report);setFullscreen(null);
    if(report && p.featured){setReportId(id);setPhase('');return;}
    if(p.featured && !report) {
      setPhase('대표 후보 위치로 이동 중…');
      later(()=>{setPhase('');setFullscreen({id,view});},850);
    } else setPhase('');
  }
  function selectParcel(id) {
    clearTimers();setPhase('');
    const p=SAMPLE_PARCELS.find(item=>item.id===id);if(!p)return;
    if(!visibleParcels.some(item=>item.id===id))setFilter(f=>({...f,region:p.region,risk:'전체'}));
    setShowList(false);
    addMessage(`${p.region} ${p.name}을 선택했습니다. ${p.featured?'모의 전후 영상을 열겠습니다.':'이 후보는 기본 요약을 제공합니다.'}`,{id});
    openParcel(id);
  }
  function showcase(id) {setFilter(f=>({...f,region:'전체',risk:'전체'}));selectParcel(id);}
  function openNotification(id, recipient='friend') {
    const p=SAMPLE_PARCELS.find(item=>item.id===id && item.featured);
    if(!p)return;
    setNotification({id,recipient});
    addMessage(`${p.region} ${p.name}의 카카오톡 메시지를 준비했습니다. 수신자와 내용을 확인한 뒤 실제 발송 또는 모의 전송을 선택하세요. 아직 발송하지 않았습니다.`);
  }
  function submit(text) {
    const q=text.trim();if(!q||phase||notification)return;
    const command=interpretCommand(q,{...filter,selectedId},SAMPLE_PARCELS);
    if(command.kind==='reset'){reset();return;}
    clearTimers();setPrompt('');setDetailOpen(false);setFullscreen(null);setTerrain(null);setRoute(null);setShowList(false);
    setMessages(old=>[...old,{role:'user',text:q}]);
    if(command.kind==='help'){addMessage(command.text);return;}
    if(command.kind==='notifyChoose'){addMessage(command.text,{notifyIds:command.ids,recipient:command.recipient});return;}
    if(command.kind==='notify'){openNotification(command.id,command.recipient);return;}
    if(command.kind==='terrain'){
      const p=SAMPLE_PARCELS.find(item=>item.id===command.id);if(!p)return;
      setFilter(f=>({...f,region:p.region,risk:'전체',mapMode:'pins'}));setSelectedId(p.id);setRevealed(true);setMapRevision(v=>v+1);
      addMessage(`${p.region} ${p.name}의 ${command.live?'VWorld 3D 지형 조회 화면':'모의 지형 높이·성토량 분석 화면'}을 엽니다. 실제 성토 높이는 과거·현재 표고 자료가 필요합니다.`,{id:p.id});
      setTerrain({id:p.id,live:command.live,report:command.report});return;
    }
    if(command.kind==='report'){
      const p=SAMPLE_PARCELS.find(item=>item.id===command.id);
      setFilter(f=>({...f,region:p.region,risk:'전체'}));
      addMessage(`${p.region} ${p.name}의 현장점검 사전 검토서 PDF를 열었습니다. 상단 인쇄 버튼을 이용할 수 있습니다. 실제 조사가 아닌 모의 수치이며 담당자 확인이 필요합니다.`,{id:p.id,report:true});
      openParcel(p.id,command.view,true);return;
    }
    setPhase('명령 해석 중…');
    later(()=>setPhase('모의 후보 데이터 조회 중…'),360);
    later(()=>{
      const next={region:command.region,risk:command.risk,mapMode:command.mapMode,baseLayer:command.baseLayer==='satellite'&&!key?'street':command.baseLayer};
      setFilter(next);setRevealed(true);setMapRevision(v=>v+1);
      if(command.baseLayer==='satellite'&&!key)setMessage('항공영상 지도는 VWorld API 키가 필요합니다. 기본지도를 유지합니다.');
      if(['stats','briefing','timeline','verify','route'].includes(command.kind)) {
        setPhase('');setSelectedId(null);
        const found=SAMPLE_PARCELS.filter(p=>(next.region==='전체'||p.region===next.region)&&(next.risk==='전체'||p.risk===next.risk));
        const scope=next.region==='전체'?'울주군 전역':next.region;
        if(command.kind==='stats'||command.kind==='briefing') {
          addMessage(`${scope}의 ${found.length}개 모의 후보를 집계했습니다. ${command.kind==='briefing'?'현재 시연 데이터와 점검 상태 기준 업무 브리핑입니다.':'위험도 및 읍·면별 분포를 확인할 수 있습니다.'}`,{analytics:{kind:command.kind,summary:summarize(found,statusOverrides)}});
        } else if(command.kind==='route') {
          const plan=inspectionRoute(found,statusOverrides);setRoute(plan);
          addMessage(plan.stops.length?`${scope}의 고우선 미완료 후보 ${plan.stops.length}곳을 선정했습니다. 지도에 번호와 직선 연결 동선을 표시합니다.`:'조건에 맞는 고우선 미완료 후보가 없습니다.',{analytics:{kind:'route',route:plan}});
        } else {
          const p=SAMPLE_PARCELS.find(p=>p.id===command.id);setSelectedId(p.id);setFilter(f=>({...f,region:p.region,risk:'전체',mapMode:'pins'}));
          if(command.kind==='timeline')addMessage(`${p.region} ${p.name}의 모의 시계열 변화를 표시합니다. 중간 월 수치는 시연용 가정입니다.`,{analytics:{kind:'timeline',parcel:p,series:timeline(p)}});
          else addMessage(`${p.region} ${p.name}의 행정정보 대조 항목을 정리했습니다. 실제 신고·허가 원장 조회는 이루어지지 않았습니다.`,{analytics:{kind:'verify',parcel:p,status:statusOverrides[p.id]||p.status}});
        }
      } else if(command.kind==='search') {
        setSelectedId(null);setPhase('');
        const found=SAMPLE_PARCELS.filter(p=>(next.region==='전체'||p.region===next.region)&&(next.risk==='전체'||p.risk===next.risk));
        addMessage(`${next.region==='전체'?'울주군 전역':next.region}의 시연 데이터에서 ${found.length}개 변화 후보를 조회했습니다. ${next.mapMode==='pins'?'필지 핀':next.mapMode==='heat'?'모의 위험도 보간 히트맵':'원형 클러스터'}으로 표시합니다.${next.mapMode==='heat'?' 실제 위험 확률·농지 경계가 아닙니다.':''}${command.note?' '+command.note:''}`,{summary:{total:found.length,high:found.filter(p=>p.riskKey==='high').length,regions:new Set(found.map(p=>p.region)).size},ids:found.filter(p=>p.featured).map(p=>p.id)});
      } else {
        const p=SAMPLE_PARCELS.find(p=>p.id===command.id);
        addMessage(`${p.region} ${p.name}의 ${p.featured?'상세 영상':'기본 요약'}을 표시합니다. ${command.note||'AI 생성 모의 영상으로 변화 징후를 비교합니다.'}`,{id:p.id});
        openParcel(p.id,command.view);
      }
    },960);
  }
  // Fractional positions stay within the available workspace when the viewport changes.
  function startChatDrag(event) {
    if(active || event.button!==0 || !layoutRef.current || !chatRef.current)return;
    const panel=chatRef.current.getBoundingClientRect();
    dragRef.current={id:event.pointerId,dx:event.clientX-panel.left,dy:event.clientY-panel.top};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveChatDrag(event) {
    const drag=dragRef.current;
    if(!drag || drag.id!==event.pointerId || active || !layoutRef.current || !chatRef.current)return;
    const layout=layoutRef.current.getBoundingClientRect(), panel=chatRef.current.getBoundingClientRect();
    const fit=(value,space)=>space>0?Math.min(1,Math.max(0,value/space)):.5;
    setChatPosition({x:fit(event.clientX-layout.left-drag.dx-8,layout.width-panel.width-16),y:fit(event.clientY-layout.top-drag.dy-8,layout.height-panel.height-16)});
  }
  function stopChatDrag(event) {if(dragRef.current?.id===event.pointerId)dragRef.current=null;}
  function moveChatByKey(event) {
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    const delta={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[event.key];
    setChatPosition(old=>({x:Math.max(0,Math.min(1,(old?.x??.5)+delta[0])),y:Math.max(0,Math.min(1,(old?.y??1)+delta[1]))}));
  }
  function changeStatus() {
    if(!selected)return;
    const current=statusOverrides[selected.id]||selected.status;
    const next=current==='미배정'?'점검 예정':current==='점검 예정'?'점검 완료':'미배정';
    setStatusOverrides(v=>({...v,[selected.id]:next}));setMessage(`${selected.name}: ${next} (시연용 임시 변경)`);
  }
  function changeLayer(layer) {
    if(layer==='satellite'&&!key){setMessage('항공영상 지도는 VWorld API 키 설정이 필요합니다.');return;}
    setFilter(f=>({...f,baseLayer:layer}));
  }
  function closeComparison(){setFullscreen(null);setDetailOpen(true);}
  return (
    <div className={`fullscreen-app ai-workspace${active?' ai-active':''}${chatHidden?' ai-chat-hidden':''}${chatDock==='right'?' ai-dock-right':''}`}>
      <header className="ai-header">
        <div className="ai-brand"><div className="ai-logo"><Icon name="spark" size={26}/></div><div><strong>울주<em>AI</em> 불법성토 모니터링</strong><small>프로일잘러의 업무 혁신 정책 연구단</small></div></div>
        <div className="ai-header-actions"><span className="ai-demo-tag">DEMO · 모의 분석</span><button onClick={()=>setShowGuide(true)}><Icon name="help" size={16}/> 시연 안내</button><ChangeLab/><button className="ai-chat-toggle" type="button" onClick={()=>setChatHidden(v=>!v)} aria-expanded={!chatHidden} aria-controls="ulju-chat-panel" title={chatHidden?'AI 채팅 열기':'AI 채팅 숨기기'}><Icon name="spark" size={16}/> {chatHidden?'채팅 열기':'채팅 숨기기'}</button><button onClick={reset}><Icon name="spark" size={16}/> 새 대화</button></div>
      </header>
      <main className="ai-layout" ref={layoutRef}>
        <div className="ai-map-stage">
          <RealMap parcels={mapParcels} route={route?.stops} revision={mapRevision} selected={selected} region={filter.region} onSelect={selectParcel} baseLayer={filter.baseLayer} apiKey={key} mapMode={filter.mapMode}/>
          <div className="ai-map-controls"><div className="ai-map-switch" role="group" aria-label="배경지도"><button className={filter.baseLayer==='street'?'on':''} onClick={()=>changeLayer('street')}><Icon name="map" size={16}/> 일반지도</button><button className={filter.baseLayer==='satellite'?'on':''} onClick={()=>changeLayer('satellite')}><Icon name="layers" size={16}/> 항공영상</button></div>{revealed&&<div className="ai-map-switch" role="group" aria-label="후보 표시 방식"><button className={filter.mapMode==='cluster'?'on':''} onClick={()=>{setRoute(null);setFilter(f=>({...f,mapMode:'cluster'}));}}>◉ 클러스터</button><button className={filter.mapMode==='pins'?'on':''} onClick={()=>{setRoute(null);setFilter(f=>({...f,mapMode:'pins'}));}}><Icon name="pin" size={15}/> 필지 핀</button><button className={filter.mapMode==='heat'?'on':''} onClick={()=>{setRoute(null);setFilter(f=>({...f,mapMode:'heat'}));}}>히트맵</button></div>}</div>
          {revealed&&<div className="ai-map-status"><span className="ai-status-dot"/><div><strong>{filter.region==='전체'?'울주군 전역':filter.region} · {mapParcels.length}개 모의 후보</strong><small>고우선 {highCount}개 · {route?'모의 직선 동선':filter.risk==='전체'?'전체 우선순위':filter.risk}</small></div><button onClick={()=>setShowList(v=>!v)} aria-expanded={showList}>목록 {showList?'−':'+'}</button></div>}
          {showList&&revealed&&<aside className="ai-candidates" aria-label="가상 후보 목록"><div className="ai-list-head"><b>변화 후보 {mapParcels.length}건</b><button onClick={()=>setShowList(false)} aria-label="목록 닫기">×</button></div>{mapParcels.map(p=><button key={p.id} onClick={()=>selectParcel(p.id)}><span className={`parcel-marker-dot ${p.riskKey}`}/><span><b>{p.region} {p.name}</b><small>{p.featured?'상세 영상 제공':p.id}</small></span><RiskPill parcel={p}/></button>)}{!mapParcels.length&&<p>조건에 맞는 후보가 없습니다.</p>}</aside>}
          {detailOpen&&selected&&(selected.featured?<ParcelDetail key={`${selected.id}-${detailVersion}`} parcel={selected} initialTab={detailTab} status={statusOverrides[selected.id]||selected.status} onStatusUpdate={changeStatus} onClose={()=>setDetailOpen(false)} onOpenGuide={()=>setShowGuide(true)} onFullscreen={()=>setFullscreen({id:selected.id,view:'side'})} onReport={()=>setReportId(selected.id)}/>:<SpotSummary key={selected.id} parcel={selected} onClose={()=>setDetailOpen(false)} onShowcase={showcase}/>)}
          {revealed&&filter.mapMode==='heat'&&<div className="ai-heat-legend"><b>모의 위험도 보간</b><i/><span><small>낮음</small><small>높음</small></span><small>실제 농지·위법 확률 아님</small></div>}
          <div className="ai-map-disclaimer">지도 위치·읍면 분류 미검증 · 영상·수치 및 변화 탐지 모두 모의 시연</div>
        </div>
        <section id="ulju-chat-panel" ref={chatRef} hidden={chatHidden} className={`ai-chat${active?' ai-chat-active':''}${!active&&chatPosition?' ai-chat-moved':''}`} style={!active&&chatPosition?{'--chat-x':chatPosition.x,'--chat-y':chatPosition.y}:undefined} aria-label="AI 공간정보 대화">
          <div className="ai-chat-tools">
            {!active?<><button className="ai-chat-grip" type="button" onPointerDown={startChatDrag} onPointerMove={moveChatDrag} onPointerUp={stopChatDrag} onPointerCancel={stopChatDrag} onLostPointerCapture={stopChatDrag} onKeyDown={moveChatByKey} aria-label="채팅창 이동: 드래그 또는 방향키" title="드래그 또는 방향키로 이동"><span aria-hidden="true">⠿</span> 창 이동</button><button type="button" onClick={()=>setChatPosition(null)} title="기본 위치 복원">기본 위치</button></>:<button className="ai-dock-toggle" type="button" onClick={()=>setChatDock(v=>v==='left'?'right':'left')} title="채팅 패널 위치 변경">{chatDock==='left'?'오른쪽으로 →':'← 왼쪽으로'}</button>}
            <button className="ai-chat-minimize" type="button" onClick={()=>setChatHidden(true)} aria-label="AI 채팅 숨기기" title="지도만 보기">− 숨기기</button>
          </div>
          {!active?<div className="ai-intro"><span className="ai-intro-icon"><Icon name="spark" size={30}/></span><h1>어떤 농지를 분석할까요?</h1><p>질문하면, 분석하고, 지도에 답합니다.</p><small>정책연구용 규칙 기반 모의 시연 · 실제 AI 모델 미연동</small></div>:<><div className="ai-chat-heading"><Icon name="spark" size={20}/><div><strong>울주AI 분석 비서</strong><small>시연용 명령 처리 · 울주군</small></div></div><div className="ai-conversation" role="log" aria-label="대화 내역" aria-live="polite">{messages.map((m,i)=><article key={i} className={`ai-msg ai-msg-${m.role}`}>{m.role==='assistant'&&<div className="ai-msg-label"><Icon name="spark" size={15}/> 울주AI <span>모의 응답</span></div>}<p>{m.text}</p>{m.analytics&&<AnalyticsCard data={m.analytics} onCommand={submit} disabled={!!phase||!!notification}/>} {m.summary&&<div className="ai-result-grid">{[['후보',m.summary.total],['고우선',m.summary.high],['읍·면',m.summary.regions]].map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>}{m.ids?.map(id=>{const p=SAMPLE_PARCELS.find(x=>x.id===id);return <button className="ai-result-link" key={id} disabled={!!phase} onClick={()=>submit(`${p.region} ${p.name} 상세 분석`)}><Icon name="image" size={16}/>{p.region} {p.name}<span>→</span></button>;})}{m.notifyIds?.map(id=>{const p=SAMPLE_PARCELS.find(x=>x.id===id);return <button className="ai-result-link ai-kakao-link" key={id} disabled={!!phase||!!notification} onClick={()=>submit(`${p.region} ${p.name} ${m.recipient==='self'?'나에게':'담당자에게'} 카카오톡으로 보내줘`)}><span className="ai-talk-icon">톡</span>{p.region} {p.name} 전송<span>→</span></button>;})}{m.report&&m.id&&<button className="ai-result-link" onClick={()=>setReportId(m.id)}><Icon name="file" size={16}/> PDF 다시 열기 · 인쇄<span>→</span></button>}{m.id&&<button className="ai-result-link" disabled={!!phase} onClick={()=>selectParcel(m.id)}><Icon name="pin" size={16}/> 후보 다시 열기<span>→</span></button>}</article>)}{phase&&<div className="ai-working" role="status"><span className="ai-spinner"/>{phase}</div>}<div ref={chatEnd}/></div></>}
          <div className="ai-composer-area"><div className="ai-suggestions">{(active?['필지 핀으로 보여줘','삼남읍 상세 분석','AI 분석 보여줘','점검보고서 작성','담당자에게 카카오톡으로 보내줘']:SUGGESTIONS).map(q=><button key={q} className={q.includes('카카오톡')?'ai-kakao-suggestion':undefined} disabled={!!phase||!!notification} onClick={()=>submit(q)}>{q}<span>↗</span></button>)}</div><details className="ai-extra-suggestions"><summary>추가 분석 명령</summary><div className="ai-suggestions">{EXTRA_SUGGESTIONS.map(q=><button key={q} disabled={!!phase||!!notification} onClick={()=>submit(q)}>{q}<span>↗</span></button>)}</div></details><form className="ai-composer" onSubmit={e=>{e.preventDefault();submit(prompt);}}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="울주군 농지에 대해 질문하세요" aria-label="AI에게 질문" maxLength={300}/><button type="submit" disabled={!prompt.trim()||!!phase} aria-label="질문 전송">↑</button></form><div className="ai-composer-caption"> <Icon name="map" size={13}/> 공간정보 시연 모드 <span>실제 위법 판정 아님</span></div></div>
        </section>
      </main>
      {fullscreen&&selected&&fullscreen.id===selected.id&&getSatelliteImages(selected.id)&&<FullscreenComparison key={`${selected.id}-${detailVersion}`} parcel={selected} initialMode={fullscreen.view} onClose={closeComparison} onReport={()=>{setFullscreen(null);setDetailOpen(true);setDetailTab('checklist');setDetailVersion(v=>v+1);setReportId(selected.id);}}/>}
      {terrain&&<TerrainAnalysis key={terrain.id} parcel={SAMPLE_PARCELS.find(p=>p.id===terrain.id)} initialLive={terrain.live} initialReport={terrain.report} onClose={()=>setTerrain(null)}/>}
      {reportId&&<InspectionReport key={reportId} parcelId={reportId} onClose={()=>setReportId(null)}/>}
      {notification&&<NotifyOfficer key={notification.id} parcel={SAMPLE_PARCELS.find(p=>p.id===notification.id)} initialTarget={notification.recipient} onClose={()=>setNotification(null)} onDelivery={event=>addMessage(event.mode==='actual'?`${event.parcelName} · 카카오 API 발송 성공 응답을 받았습니다. 수신 카카오톡에서 확인하세요.`:`${event.parcelName} · 모의 전송 완료. 실제 카카오톡 메시지는 발송하지 않았습니다.`)}/>}
      {message&&<div className="toast"><Icon name="info" size={16}/>{message}<button onClick={()=>setMessage('')} aria-label="알림 닫기">×</button></div>}
      {showGuide&&<div className="dialog-overlay" onClick={()=>setShowGuide(false)}><div className="guide-dialog" role="dialog" aria-modal="true" aria-label="시연 안내" onClick={e=>e.stopPropagation()}><button className="icon-button guide-x" onClick={()=>setShowGuide(false)} aria-label="닫기">×</button><span className="guide-eyebrow">프로일잘러의 업무 혁신 정책 연구단</span><h2>대화형 공간정보 시연</h2><ol><li>“울주군 불법성토 의심지역을 보여줘”</li><li>“필지 핀으로 보여줘” 또는 “위험도가 높은 농지를 보여줘”</li><li>“삼남읍을 보여줘” → 해당 지역 핀 표시</li><li>“울주군 읍면별 통계 분석” / “위험도별 분류”</li><li>“삼남읍 시계열 변화 추적” / “신고·허가 교차 검증”</li><li>“울주군 현장점검 동선 추천” / “농지 변화 히트맵” / “오늘의 농지 모니터링 브리핑”</li><li>“삼남읍 상세 분석” → 전후 영상 나란히 비교</li><li>“AI 분석 보여줘” 또는 03 AI 분석 버튼</li><li>“삼남읍 고도 분석” / “3D 지도로 보여줘” / “성토량을 추정해 줘” → 지형 분석</li><li>“점검보고서 작성” → 점검보고서 PDF 및 인쇄</li><li>“담당자에게 카카오톡으로 보내줘” → 수신자 확인 후 실제 또는 모의 발송</li></ol><div className="guide-warning">30개 모의 후보, 대표 영상 2곳, 규칙 기반 명령 해석을 사용합니다. 실제 AI·실제 영상·신고 및 허가 DB는 연계되지 않았습니다.</div><button className="action-primary" onClick={()=>setShowGuide(false)}>시연 시작</button></div></div>}
    </div>
  );
}
