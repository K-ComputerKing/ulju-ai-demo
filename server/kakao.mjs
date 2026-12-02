import { randomBytes, timingSafeEqual } from 'node:crypto';

const LOCAL_ORIGIN = 'http://localhost:5173';
const COOKIE = 'ulju_kakao_sid';
const CANDIDATES = {
  'DEMO-SN-01': ['삼남읍 대표 사례 A', '34.8', '420'],
  'DEMO-OY-01': ['온양읍 대표 사례 B', '41.3', '510'],
};
const random = () => randomBytes(32).toString('hex');
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function json(res, status, data) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
}
function page(res, ok, detail = '') {
  const safeDetail = String(detail).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  res.writeHead(ok ? 200 : 400, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"});
  res.end(`<!doctype html><html lang="ko"><meta charset="utf-8"><title>카카오 연결</title><body style="font:18px sans-serif;padding:32px"><h2>${ok ? '카카오 로그인 완료' : '카카오 로그인 실패'}</h2><p>${ok ? '이 탭을 닫고 기존 화면에서 연결 상태 확인을 누르세요.' : '이 탭을 닫고 기존 화면에서 오류 내용을 확인하세요.'}</p>${safeDetail ? `<p>${safeDetail}</p>` : ''}</body></html>`);
}
async function readJson(req) {
  let data = '';
  for await (const chunk of req) { data += chunk; if (data.length > 4096) throw new Error('요청 크기 초과'); }
  return JSON.parse(data);
}
function apiError(status, body) {
  const code = typeof body?.code === 'number' || typeof body?.error === 'string' ? String(body.code ?? body.error).slice(0,80) : '';
  return `카카오 API 오류 (HTTP ${status}${code ? `, 코드 ${code}` : ''}). 권한, 동의항목, 앱 설정 및 토큰을 확인하세요.`;
}
export function demoText(id) {
  const p = Object.hasOwn(CANDIDATES,id) ? CANDIDATES[id] : null;
  if (!p) return null;
  return `[모의 시연 · 실제 조사 결과 아님]\n울주군 농지 변화 후보 확인 요청\n${p[0]} (${id})\n가상 변화율 ${p[1]}% / 면적 ${p[2]}㎡\n신고·허가 이력 대조 및 현장 확인 절차 시연\nAI 생성 영상·가상 수치이며 성토·오염·위법 여부 미확정.`;
}
export function kakaoMiddleware(env, fetcher = fetch) {
  const ORIGIN = new URL(env.KAKAO_PUBLIC_ORIGIN || LOCAL_ORIGIN).origin;
  if (ORIGIN !== LOCAL_ORIGIN && !ORIGIN.startsWith('https://')) throw new Error('KAKAO_PUBLIC_ORIGIN must use HTTPS');
  const CALLBACK = `${ORIGIN}/api/kakao/callback`;
  const secure = ORIGIN.startsWith('https://') ? '; Secure' : '';
  const cookie = id => `${COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/api/kakao; Max-Age=7200${secure}`;
  const sessions = new Map();
  const configured = Boolean(env.KAKAO_REST_API_KEY && env.KAKAO_CLIENT_SECRET);
  let link = ORIGIN;
  try { if (env.KAKAO_MESSAGE_LINK) { const u = new URL(env.KAKAO_MESSAGE_LINK); if (['https:', 'http:'].includes(u.protocol) && !u.username && !u.password) link = u.href; } } catch { /* default local link */ }
  async function call(url, token, form) {
    const response = await fetcher(url, {method:form ? 'POST':'GET', headers:{Authorization:`Bearer ${token}`, ...(form ? {'Content-Type':'application/x-www-form-urlencoded;charset=utf-8'}:{})}, ...(form ? {body:form}:{}), signal:AbortSignal.timeout(15000)});
    const data = await response.json();
    return {response, data};
  }
  return async (req, res, next) => {
    const url = new URL(req.url, ORIGIN);
    if (!url.pathname.startsWith('/api/kakao/')) return next();
    if (ORIGIN === LOCAL_ORIGIN && req.headers.host !== 'localhost:5173') return json(res,403,{error:'http://localhost:5173 에서만 사용할 수 있습니다.'});
    if (req.method === 'POST' && (req.headers.origin !== ORIGIN || !String(req.headers['content-type']).startsWith('application/json'))) return json(res,403,{error:'허용되지 않은 요청입니다.'});
    const now = Date.now();
    for (const [id,s] of sessions) if (s.deadline < now) sessions.delete(id);
    const sid = (req.headers.cookie || '').split(';').map(s=>s.trim()).find(s=>s.startsWith(`${COOKIE}=`))?.slice(COOKIE.length+1);
    let s = sessions.get(sid);
    const connected = () => Boolean(s?.token && s.expires > Date.now());
    try {
      if (url.pathname === '/api/kakao/status' && req.method === 'GET') return json(res,200,{configured,connected:connected(),friendsRequested:!!s?.friendsRequested,error:s?.error || '',link,expiresAt:connected()?s.expires:null});
      if (!configured) return json(res,503,{error:'서버 환경변수 KAKAO_REST_API_KEY와 KAKAO_CLIENT_SECRET을 설정하고 재시작하세요.'});
      if (url.pathname === '/api/kakao/login' && req.method === 'GET') {
        const id = random();
        if (sid) sessions.delete(sid);
        if (sessions.size > 100) sessions.delete(sessions.keys().next().value);
        s = {state:random(),pendingUntil:now+600000,deadline:now+7200000,friendsRequested:url.searchParams.get('friends')==='1',recipients:new Set()};
        sessions.set(id,s);
        const q = new URLSearchParams({client_id:env.KAKAO_REST_API_KEY,redirect_uri:CALLBACK,response_type:'code',scope:s.friendsRequested?'talk_message,friends':'talk_message',state:s.state,prompt:'login'});
        res.writeHead(302,{'Location':`https://kauth.kakao.com/oauth/authorize?${q}`,'Set-Cookie':cookie(id),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});return res.end();
      }
      if (url.pathname === '/api/kakao/callback' && req.method === 'GET') {
        if (!s || s.pendingUntil < now || !same(s.state,url.searchParams.get('state'))) return page(res,false,'로그인 세션 또는 state가 만료되었습니다. 처음부터 다시 로그인하세요.');
        s.state = null;
        if (url.searchParams.has('error') || !url.searchParams.get('code')) {s.error='로그인이 취소되었거나 동의 권한이 없습니다.'; return page(res,false,s.error);}
        const form = new URLSearchParams({grant_type:'authorization_code',client_id:env.KAKAO_REST_API_KEY,client_secret:env.KAKAO_CLIENT_SECRET,redirect_uri:CALLBACK,code:url.searchParams.get('code')});
        try {
          const r = await fetcher('https://kauth.kakao.com/oauth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=utf-8'},body:form,signal:AbortSignal.timeout(15000)});
          const d = await r.json();
          if (!r.ok || !d.access_token || !Number.isFinite(d.expires_in)) {s.error=apiError(r.status,d);return page(res,false,s.error);}
          s.token=d.access_token;s.expires=Date.now()+d.expires_in*1000;s.error='';return page(res,true);
        } catch {s.error='토큰 요청 실패. 인터넷 연결을 확인하세요.';return page(res,false,s.error);}
      }
      if (url.pathname === '/api/kakao/disconnect' && req.method === 'POST') {sessions.delete(sid);res.setHeader('Set-Cookie',`${COOKIE}=; HttpOnly; SameSite=Lax; Path=/api/kakao; Max-Age=0${secure}`);return json(res,200,{ok:true});}
      if (!connected()) return json(res,401,{error:'카카오 로그인이 필요하거나 토큰이 만료되었습니다.'});
      if (url.pathname === '/api/kakao/friends' && req.method === 'GET') {
        const {response,data} = await call('https://kapi.kakao.com/v1/api/talk/friends?limit=100',s.token);
        if (!response.ok) return json(res,response.status,{error:apiError(response.status,data)});
        const friends=(data.elements || []).filter(x=>typeof x.uuid==='string' && x.allowed_msg !== false).map(x=>({uuid:x.uuid,name:String(x.profile_nickname || '카카오 친구')}));
        s.recipients=new Set(friends.map(x=>x.uuid));
        return json(res,200,{friends,more:!!data.after_url});
      }
      if (url.pathname === '/api/kakao/send' && req.method === 'POST') {
        const body=await readJson(req);const message=demoText(body.parcelId);
        if (!message || !['self','friend'].includes(body.target) || (body.target==='friend' && !s.recipients.has(body.uuid))) return json(res,400,{error:'후보 또는 수신자가 올바르지 않습니다. 친구 목록을 다시 조회하세요.'});
        if (s.sending || now-(s.lastSend||0)<3000) return json(res,429,{error:'중복 발송 방지를 위해 잠시 후 다시 시도하세요.'});
        s.sending=true;s.lastSend=now;
        const form=new URLSearchParams({template_object:JSON.stringify({object_type:'text',text:message,link:{web_url:link,mobile_web_url:link},button_title:'시연 안내'})});
        if (body.target==='friend') form.set('receiver_uuids',JSON.stringify([body.uuid]));
        try {
          const endpoint=body.target==='self'?'https://kapi.kakao.com/v2/api/talk/memo/default/send':'https://kapi.kakao.com/v1/api/talk/friends/message/default/send';
          const {response,data}=await call(endpoint,s.token,form);
          const ok=response.ok && (body.target==='self'?data.result_code===0:Array.isArray(data.successful_receiver_uuids)&&data.successful_receiver_uuids.includes(body.uuid));
          if (!ok) return json(res,response.ok?422:response.status,{error:apiError(response.status,data)});
          return json(res,200,{ok:true});
        } finally {s.sending=false;}
      }
      return json(res,404,{error:'지원하지 않는 요청입니다.'});
    } catch { return json(res,502,{error:'요청 처리 실패. 인터넷 또는 카카오 설정을 확인하세요. 발송 응답을 확인하지 못했다면 카카오톡을 먼저 확인하세요.'}); }
  };
}
export default function kakaoPlugin(env) {
  return {name:'ulju-local-kakao',configureServer(server){server.middlewares.use(kakaoMiddleware(env));}};
}
