// Common valid footprint, then consecutive differences from frame 0.
export function detect(frames,w,h,threshold,minimum,span) {
  const n=w*h, mask=new Uint8Array(n), queue=new Int32Array(n)
  const base=frames[0], last=frames.at(-1)
  let valid=0, total=0
  for(let i=0;i<n;i++){
    const k=i*4
    let run=0, ok=base[k+3]===255
    for(let j=1;ok && j<frames.length;j++){
      const a=frames[j]
      ok=a[k+3]===255
      const d=(a[k]-base[k])**2+(a[k+1]-base[k+1])**2+(a[k+2]-base[k+2])**2
      run=d>=3*threshold**2 ? run+1 : 0
    }
    if(ok){valid++;mask[i]=Number(run>=span)}
  }
  if(!valid)throw Error('공통으로 불투명한 영역이 없습니다.')
  const overlay=last.slice(), rows=[]
  function push(i,end){
    if(mask[i]){mask[i]=0;queue[end++]=i}
    return end
  }
  for(let i=0;i<n;i++){
    if(!mask[i])continue
    let end=push(i,0), left=w,right=0,top=h,bottom=0
    for(let p=0;p<end;p++){
      const a=queue[p], x=a%w, y=Math.floor(a/w)
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
      if(x)end=push(a-1,end)
      if(x<w-1)end=push(a+1,end)
      if(y)end=push(a-w,end)
      if(y<h-1)end=push(a+w,end)
    }
    if(end<minimum)continue
    total+=end
    if(rows.length>=10000)throw Error("검출 구역이 너무 많습니다. 최소 연결 면적을 높이세요.")
    rows.push({left,top,width:right-left+1,height:bottom-top+1,pixels:end})
    for(let p=0;p<end;p++){
      const k=queue[p]*4
      overlay[k]=255;overlay[k+1]*=.35;overlay[k+2]*=.35
    }
  }
  return {valid,total,overlay,rows:rows.sort((a,b)=>b.pixels-a.pixels)}
}
