import {timingSafeEqual} from 'node:crypto'
import process from 'node:process'
let busy=false
export async function analysis(req,res){
  function fail(status, detail){
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify({detail}))
  }
  const {ANALYSIS_URL:url,ANALYSIS_TOKEN:token,ANALYSIS_PASSWORD:password}=process.env
  if(req.method!=='POST')return fail(405,'POST only')
  if(!url||!token||token.length<32||!password||password.length<16)return fail(503,'웹 서버에 분석 연결 설정이 필요합니다.')
  const input=Buffer.from(req.headers['x-analysis-password']||'')
  if(input.length!==Buffer.byteLength(password)||!timingSafeEqual(input,Buffer.from(password)))return fail(403,'분석 비밀번호를 확인하세요.')
  if(busy)return fail(429,'분석 중입니다. 잠시 후 다시 시도하세요.')
  const size=Number(req.headers['content-length']),type=req.headers['content-type']||''
  if(!size||size>24*1024**2)return fail(413,'요청 크기를 24 MiB 이하로 줄여 주세요.')
  if(!type.startsWith('multipart/form-data;'))return fail(415,'영상 형식을 확인하세요.')
  busy=true
  try{
    const upstream=await fetch(new URL('/detect',url),{method:'POST',redirect:'error',
      headers:{authorization:'Bearer '+token,'content-type':type,'content-length':String(size)},
      body:req,duplex:'half',signal:AbortSignal.timeout(90000)})
    const data=await upstream.json()
    if(!upstream.ok)return fail(upstream.status,data.detail||'분석 실패')
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }catch{fail(502,'분석 서버 주소와 연결 상태를 확인하세요.')}
  finally{busy=false}
}
