// 제한된 한국어 명령을 해석하는 발표용 규칙 엔진. 실제 LLM/영상 분석은 호출하지 않습니다.
export function interpretCommand(input, context, parcels) {
  const q = input.trim().toLowerCase();
  const compact = q.replace(/[\s·ㆍ]/g, '');
  const regions = [...new Set(parcels.map(p => p.region))];
  const mentioned = regions.filter(r => compact.includes(r) || compact.includes(r.slice(0, -1)));
  const explicitId = parcels.find(p => q.includes(p.id.toLowerCase()));
  const named = explicitId || (/대표\s*(?:사례\s*)?a\b/i.test(q) ? parcels.find(p => p.id === 'DEMO-SN-01') : /대표\s*(?:사례\s*)?b\b/i.test(q) ? parcels.find(p => p.id === 'DEMO-OY-01') : null);
  const all = /전체|전역|모든|울주군/.test(compact) && !mentioned.length;
  const region = named?.region || mentioned[0] || (all ? '전체' : context.region);
  const risk = /높|고위험|고우선|위험도가가장|우선점검|위험지역/.test(compact) ? '높음' : /보통|중간|중위험/.test(compact) ? '보통' : /낮|저위험/.test(compact) ? '낮음' : (all || mentioned.length ? '전체' : context.risk);
  const mapMode = /히트맵|열지도|밀집도|핫스팟/.test(compact) ? 'heat' : /클러스터|원형|묶어서/.test(q) ? 'cluster' : /핀|비콘|개별/.test(q) ? 'pins' : (mentioned.length || named ? 'pins' : all ? 'cluster' : context.mapMode);
  const baseLayer = /일반지도|기본지도/.test(compact) ? 'street' : /항공영상지도|위성지도|항공지도|위성사진지도/.test(compact) ? 'satellite' : context.baseLayer;
  const filter = {region, risk, mapMode, baseLayer};
  if (/초기화|처음으로|새대화|리셋|처음화면/.test(compact)) return {kind:'reset'};
  if (mentioned.length > 1 && !named) return {kind:'help', text:'한 번에 한 읍·면을 선택할 수 있습니다. 전체 현황 또는 특정 읍·면을 요청해 주세요.'};
  const matching = parcels.filter(p => (region === '전체' || p.region === region) && (risk === '전체' || p.risk === risk));
  const selected = parcels.find(p => p.id === context.selectedId);
  // 메시지 작성 창만 열며 자연어 명령으로 자동 발송하지 않습니다.
  const notify = /카카오톡|카카오|카톡|알림톡/.test(compact) || (/담당자|공무원/.test(compact) && /보내|전송|발송|통보|알려/.test(compact));
  if (notify) {
    if (/보내지마|전송하지마|발송하지마|취소/.test(compact)) return {kind:'help', text:'메시지를 전송하지 않습니다.'};
    const recipient = /나에게|나한테|내카카오톡|내카톡|나와의채팅|본인/.test(compact) ? 'self' : 'friend';
    const supported = parcels.filter(p=>p.featured && (p.id==='DEMO-SN-01'||p.id==='DEMO-OY-01'));
    const target = named || (mentioned.length ? supported.find(p=>p.region===region) : !all ? selected : null);
    if (target && supported.some(p=>p.id===target.id)) return {kind:'notify', id:target.id, recipient};
    return {kind:'notifyChoose', recipient, ids:supported.map(p=>p.id), text:target ? '선택한 후보는 카카오톡 시연 발송 대상이 아닙니다. 아래 대표 사례 중 하나를 선택해 주세요.' : '카카오톡으로 전달할 대표 사례를 선택해 주세요. 실제 발송 전 수신자와 내용을 확인합니다.'};
  }
  const analyticsTarget = named || (!mentioned.length && !all && selected && matching.includes(selected) ? selected : [...matching].filter(p=>p.featured).sort((a,b)=>b.change-a.change)[0]);
  const scoped = { ...filter, region: analyticsTarget?.region || region };
  if (/고도|고저차|표고|높이|단면|성토량|3d|3차원|입체지형/.test(compact)) {
    const target = named || (!mentioned.length && !all ? selected : null) || analyticsTarget || matching[0];
    if (!target) return {kind:'help',text:'고도 분석할 후보를 선택해 주세요. 예: 삼남읍 고도 분석'};
    return {kind:'terrain',id:target.id,region:target.region,risk:'전체',mapMode:'pins',baseLayer:filter.baseLayer,live:/3d|3차원|실제|브이월드|vworld/.test(compact),report:/보고서|출력|인쇄/.test(compact)};
  }
  if (/경로|동선|방문순서|이동순서/.test(compact)) return {kind:'route', ...filter, mapMode:'pins'};
  if (/브리핑|일일업무|오늘의업무|업무현황/.test(compact)) return {kind:'briefing', ...filter, ...(!mentioned.length&&!named?{region:'전체',risk:'전체',mapMode:'cluster'}:{})};
  if (/시계열|시간순|월별변화|변화과정|변화추이|변화추세/.test(compact)) return analyticsTarget?.featured ? {kind:'timeline',id:analyticsTarget.id,...scoped,mapMode:'pins'} : {kind:'help',text:'시계열 시연은 삼남읍 A와 온양읍 B를 선택해 주세요.'};
  if (/신고|허가|교차검증|행정정보|행정자료|민원/.test(compact)) return analyticsTarget ? {kind:'verify',id:analyticsTarget.id,...scoped,mapMode:'pins'} : {kind:'help',text:'확인할 후보를 먼저 선택해 주세요. 실제 행정 DB는 연결되지 않았습니다.'};
  if (/통계|읍면별|지역별현황|위험도별|위험도분류|위험도분포|우선순위분류/.test(compact)) return {kind:'stats', ...filter, ...( /위험도별|위험도분류|위험도분포/.test(compact)?{risk:'전체'}:{})};
  const report = /보고서|점검표|체크리스트|검토서/.test(compact);
  const analysis = /ai분석|분석영상|스캔|탐지영상|애니메이션/.test(compact);
  const detail = named || report || analysis || /상세|전후|변화전|변화후|비교|확대|자세히|그필지|이필지/.test(compact);
  if (detail) {
    const target = named || (!mentioned.length && !all && selected && matching.includes(selected) ? selected : [...matching].filter(p=>p.featured).sort((a,b)=>b.change-a.change)[0]);
    if (!target) return {kind:'search', ...filter, note:'이 조건에는 상세 영상이 준비된 대표 사례가 없습니다. 기본 후보를 표시합니다. 상세 영상은 삼남읍 A와 온양읍 B에서 제공됩니다.'};
    if (!target.featured) return {kind:'detail', id:target.id, ...filter, region:target.region, risk:'전체', note:'이 후보는 기본 정보만 제공합니다.'};
    return {kind:report?'report':'detail', id:target.id, ...filter, region:target.region, risk:'전체', view:analysis?'analysis':/변화전/.test(compact)&&!/후/.test(compact)?'before':/변화후/.test(compact)&&!/전/.test(compact)?'after':'side'};
  }
  if (mentioned.length || all || /불법성토|성토|농지|후보|의심|위험|클러스터|히트맵|열지도|밀집도|핫스팟|비콘|필지핀|핀으로|지도|분포|현황|조회|표시|높은|낮은|보통|중간/.test(compact)) return {kind:'search', ...filter};
  return {kind:'help', text:'현재는 발표용 자연어 명령만 지원합니다. “울주군 불법성토 의심지역을 보여줘”, “삼남읍 상세 분석”, “필지 핀으로 보여줘”, “점검보고서 작성”, “담당자에게 카카오톡으로 보내줘”처럼 요청해 주세요.'};
}
