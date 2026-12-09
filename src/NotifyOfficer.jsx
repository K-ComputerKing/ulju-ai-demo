import { useEffect, useRef, useState } from 'react';
import './NotifyOfficer.css';

async function api(path, body) {
  const response = await fetch(`/api/kakao/${path}`, body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {cache:'no-store'});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '카카오 연결 오류');
  return data;
}

export default function NotifyOfficer({ parcel, onClose, initialTarget = 'self', onDelivery }) {
  const [status, setStatus] = useState(null);
  const [target, setTarget] = useState(initialTarget);
  const [friends, setFriends] = useState([]);
  const [uuid, setUuid] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [simulated, setSimulated] = useState(false);
  const panel = useRef(null);
  const message = `[모의 시연 · 실제 조사 결과 아님]\n울주군 농지 변화 후보 확인 요청\n${parcel.region} ${parcel.name} (${parcel.id})\n가상 변화율 ${parcel.change}% / 면적 ${parcel.area}㎡\n신고·허가 이력 대조 및 현장 확인 절차 시연\nAI 생성 영상·가상 수치이며 성토·오염·위법 여부 미확정.`;
  useEffect(() => {
    const d = panel.current; d.showModal();
    let active = true;
    api('status').then(data => {if(active) setStatus(data);}).catch(() => {if(active) setError('카카오 API 서버에 접속할 수 없습니다. 배포 및 서버 설정을 확인하세요.');});
    return () => {active=false;if(d.open)d.close();};
  }, []);
  async function refresh() {
    setBusy(true);setError('');
    try {const data=await api('status');setStatus(data);if(data.error)setError(data.error);if(!data.connected){setFriends([]);setUuid('');setConfirmed(false);}}
    catch {setError('카카오 API에 접속할 수 없습니다. 서버 실행 상태를 확인하세요.');}
    finally {setBusy(false);}
  }
  function login() {
    setError('');setResult('');setFriends([]);setUuid('');setSent(false);setConfirmed(false);setStatus(old=>({...old,connected:false}));
    window.open(`/api/kakao/login?friends=${target==='friend'?'1':'0'}`,'_blank','noopener,noreferrer');
    setResult('새 탭에서 카카오 로그인 및 동의 후 돌아와 연결 상태 확인을 누르세요. 새 탭이 열리지 않으면 팝업 차단을 확인하세요.');
  }
  async function loadFriends() {
    setBusy(true);setError('');setResult('');setUuid('');setConfirmed(false);setFriends([]);
    try {const data=await api('friends');setFriends(data.friends);if(!data.friends.length)setResult('발송 가능한 친구가 없습니다. 앱 멤버 등록, 친구 관계 및 양쪽 동의를 확인하세요.');else if(data.more)setResult('첫 100명만 표시합니다. 이 목록의 수신자만 선택할 수 있습니다.');}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  async function send() {
    if(!confirmed || sent || busy || !status?.connected || (target==='friend'&&!uuid))return;
    setBusy(true);setError('');setResult('');
    try {await api('send',{parcelId:parcel.id,target,uuid});setSent(true);setResult('✓ 카카오 API 발송 성공 · 수신 카카오톡에서 확인하세요.');onDelivery?.({mode:'actual',parcelName:`${parcel.region} ${parcel.name}`});}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  async function disconnect() {
    setBusy(true);setError('');
    try {await api('disconnect',{});setStatus(old=>({...old,connected:false}));setFriends([]);setUuid('');setConfirmed(false);setSent(false);setResult('로컬 연결을 해제했습니다. 카카오 계정 자체의 앱 연결은 유지됩니다.');}catch(e){setError(e.message);}finally{setBusy(false);}
  }
  function chooseTarget(event){setTarget(event.target.value);setUuid('');setConfirmed(false);setSent(false);setResult('');}
  const recipient=target==='self'?'내 카카오톡 · 나와의 채팅':friends.find(f=>f.uuid===uuid)?.name || '친구 선택 필요';
  return (
    <dialog className="notify-dialog" ref={panel} aria-labelledby="notify-title" onCancel={e=>{e.preventDefault();e.stopPropagation();if(!busy)onClose();}}>
      <div className="notify-head"><div><span>업무 전달 · 카카오 REST API</span><h2 id="notify-title">담당자에게 전송</h2></div><button type="button" autoFocus disabled={busy} onClick={onClose} aria-label="전송 창 닫기">×</button></div>
      <div className="notify-body">
        <div className="kakao-connect"><strong>{status?.connected?'● 카카오 로그인 연결됨':status?.configured?'○ 카카오 로그인 필요':'○ 카카오 API 설정 필요'}</strong><small>실제 전송 · 가상 후보 데이터</small></div>
        <label className="notify-copy-label">전송 대상<select value={target} onChange={chooseTarget} disabled={busy}><option value="self">나에게 보내기 (실제 발송 테스트)</option><option value="friend">담당자에게 보내기 (카카오 친구)</option></select></label>
        <div className="notify-actions"><button type="button" disabled={busy||!status?.configured} onClick={login}>{status?.connected?'다시 로그인':'카카오 로그인'}</button><button type="button" disabled={busy} onClick={refresh}>연결 상태 확인</button></div>
        {status?.connected && <button type="button" className="kakao-secondary" disabled={busy} onClick={disconnect}>로컬 연결 해제</button>}
        {target==='friend'&&<><button type="button" className="kakao-secondary" disabled={busy||!status?.connected} onClick={loadFriends}>발송 가능한 친구 조회</button><label className="notify-copy-label">수신자<select value={uuid} onChange={e=>{setUuid(e.target.value);setConfirmed(false);setSent(false);}} disabled={busy}><option value="">친구를 선택하세요</option>{friends.map(f=><option key={f.uuid} value={f.uuid}>{f.name}</option>)}</select></label><small>친구 목록 권한이 없다면 담당자 모드에서 다시 로그인하세요.</small></>}
        <div className="notify-recipient"><span>실제 수신 대상</span><strong>{recipient}</strong></div>
        <div className="notify-chat"><div className="notify-channel"><span className="notify-avatar" aria-hidden="true">톡</span><div><strong>울주AI 불법성토 모니터링</strong><small>기본 텍스트 메시지 내용 미리보기</small></div></div><article className="notify-bubble"><div className="notify-bubble-title">농지 변화 후보 확인 요청 · 모의</div><div className="notify-bubble-content"><p style={{whiteSpace:'pre-wrap'}}>{message}</p></div></article></div>
        <p className="notify-disclaimer">실제 발송 버튼을 누르면 카카오톡 메시지가 전달됩니다. 실제 조사 결과가 아닌 가상 영상·수치입니다. {status?.link?.startsWith('http://localhost')?'로컬 링크는 휴대전화에서 홈페이지를 열 수 없습니다.':''}</p>
        <label className="roadview-highlight"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} disabled={busy||sent}/> 수신 대상과 모의 시연 내용 확인</label>
        {error&&<div className="kakao-error" role="alert">{error}</div>}
        {result&&<div className="notify-copy-status" role="status">{result}</div>}
        {simulated&&<div className="notify-result" role="status">모의 전송 완료 · 외부 발송 없음</div>}
        <div className="notify-actions"><button type="button" onClick={()=>{setSimulated(true);onDelivery?.({mode:'simulation',parcelName:`${parcel.region} ${parcel.name}`});}} disabled={busy||simulated}>모의 전송</button><button type="button" className="notify-send" disabled={busy||sent||!status?.connected||!confirmed||(target==='friend'&&!uuid)} onClick={send}>{busy?'처리 중…':sent?'실제 발송 성공':'카카오톡 실제 발송'}</button></div>
      </div>
    </dialog>
  );
}
