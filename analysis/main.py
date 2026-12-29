import asyncio
import base64
import os
import secrets

import cv2
import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from PIL import Image, ImageOps, UnidentifiedImageError
from starlette.datastructures import UploadFile

cv2.setNumThreads(1)
app = FastAPI(title="Ulju Change", docs_url=None, redoc_url=None)
gate = asyncio.Lock()
key = os.getenv("ANALYSIS_TOKEN", "").encode()


@app.get("/health")
def health():
    return {"status": "ok", "configured": len(key) >= 32, "busy": gate.locked()}


def analyze(files, threshold, minimum, span):
    for i, upload in enumerate(files):
        with Image.open(upload.file, formats=["JPEG","PNG","WEBP"]) as im:
            if im.width * im.height > 4_000_000 or getattr(im,"is_animated",False):
                raise ValueError("400만 화소 이하의 정지 영상을 사용하세요.")
            rgba = np.asarray(ImageOps.exif_transpose(im).convert("RGBA"))
        if i == 0:
            base = rgba[:,:,:3].copy()
            valid = rgba[:,:,3] == 255
            mask = np.ones_like(valid)
            continue
        if rgba.shape[:2] != valid.shape:
            raise ValueError("모든 영상의 가로·세로 크기를 맞춰 주세요.")
        valid &= rgba[:,:,3] == 255
        if i >= len(files)-span:
            score = np.zeros(valid.shape, dtype=np.int32)
            for channel in range(3):
                diff = cv2.absdiff(base[:,:,channel], rgba[:,:,channel]).astype(np.int32)
                score += diff * diff
            mask &= score >= 3*threshold**2
            del score, diff
    if not valid.any():
        raise ValueError("공통 유효 픽셀이 없습니다.")
    n, labels, stats, _ = cv2.connectedComponentsWithStats((valid & mask).astype('uint8'), connectivity=4)
    keep = stats[:,4] >= minimum
    keep[0] = False
    if keep.sum() > 10000:
        raise ValueError("검출 구역이 너무 많습니다. 최소 연결 면적을 높이세요.")
    rows = [dict(left=x,top=y,width=w,height=h,pixels=p) for x,y,w,h,p in stats[keep].tolist()]
    rows.sort(key=lambda row:-row["pixels"])
    selected = keep[labels]
    out = rgba.copy()
    out[:,:,0][selected] = 255
    out[:,:,1:3][selected] = np.rint(out[:,:,1:3][selected]*.35)
    ok, png = cv2.imencode(".png",cv2.cvtColor(out,cv2.COLOR_RGBA2BGRA))
    if not ok:
        raise RuntimeError("PNG encoding failed")
    return dict(rows=rows,valid=int(valid.sum()),total=int(selected.sum()),
                png=base64.b64encode(png).decode())


@app.post("/detect")
async def detect(request: Request):
    if len(key) < 32:
        raise HTTPException(503,"분석 서버 토큰을 설정하세요.")
    if not secrets.compare_digest(request.headers.get("authorization","").encode(),b"Bearer "+key):
        raise HTTPException(401,"분석 서버 인증 실패")
    size = request.headers.get("content-length","")
    if not size.isdecimal() or not 0<int(size)<=24*1024**2:
        raise HTTPException(413,"요청 크기를 24 MiB 이하로 줄여 주세요.")
    if gate.locked():
        raise HTTPException(429,"분석 중입니다. 잠시 후 다시 시도하세요.")
    async with gate:
        async with request.form(max_files=8,max_fields=3,max_part_size=1024) as form:
            files = form.getlist("images")
            if not 2<=len(files)<=8 or not all(isinstance(f,UploadFile) for f in files):
                raise HTTPException(422,"영상은 2~8장이 필요합니다.")
            try:
                t,m,s = [int(form.get(k,"0")) for k in ("threshold","minimum","span")]
                if not (1<=t<=255 and 1<=m<=4000000 and 1<=s<len(files)):
                    raise ValueError("탐지 설정을 확인하세요.")
                return await run_in_threadpool(analyze,files,t,m,s)
            except (UnidentifiedImageError, OSError, Image.DecompressionBombError,cv2.error) as exc:
                raise HTTPException(422,"영상 형식을 확인하세요.") from exc
            except (ValueError, TypeError) as exc:
                raise HTTPException(422,str(exc)) from exc
