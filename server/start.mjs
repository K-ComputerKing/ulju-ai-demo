import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { kakaoMiddleware } from './kakao.mjs';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT || 8080);
if (!process.env.KAKAO_PUBLIC_ORIGIN) throw new Error('KAKAO_PUBLIC_ORIGIN is required (public HTTPS site URL)');
const origin = new URL(process.env.KAKAO_PUBLIC_ORIGIN);
if (origin.protocol !== 'https:' || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password) throw new Error('KAKAO_PUBLIC_ORIGIN must be a public HTTPS origin');
await stat(resolve(root,'index.html'));
const api = kakaoMiddleware(process.env);
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.json':'application/json; charset=utf-8','.woff2':'font/woff2'};
function fail(res, code) { if (!res.headersSent) res.writeHead(code, {'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}); res.end(); }
async function staticFile(req,res) {
  if (!['GET','HEAD'].includes(req.method)) return fail(res,405);
  let path;
  try { path=decodeURIComponent(new URL(req.url,origin).pathname); } catch { return fail(res,400); }
  if(path.startsWith('/api/') || path.split('/').some(x=>x.startsWith('.')) || path.includes('\\') || path.includes('\0')) return fail(res,404);
  const file=resolve(root, '.'+path, ...(path.endsWith('/')?['index.html']:[]));
  if (!file.startsWith(resolve(root)+sep)) return fail(res,403);
  try {
    const info=await stat(file);
    if (!info.isFile()) return fail(res,404);
    res.writeHead(200,{'Content-Type':mime[extname(file)] || 'application/octet-stream','Content-Length':info.size,'Cache-Control':path.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')return res.end();
    createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch {fail(res,404);}
}
createServer((req,res)=>{
  Promise.resolve(api(req,res,()=>staticFile(req,res))).catch(()=>fail(res,500));
}).listen(port,'0.0.0.0',()=>console.log(`Ulju demo listening on ${port}`));
