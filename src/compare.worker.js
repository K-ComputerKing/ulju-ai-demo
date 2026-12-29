import {detect} from './detect'
self.onmessage=async ({data:{files,threshold,minimum,span}})=>{
  try{
    const frames=[]
    let w,h
    for(const file of files){
      const image=await createImageBitmap(file)
      try{
        if(!w){w=image.width;h=image.height}
        if(w*h>4000000)throw Error('영상당 400만 화소 이하로 잘라 주세요.')
        if(w!==image.width||h!==image.height)throw Error('영상 크기가 다릅니다. 같은 범위와 해상도로 정렬해 주세요.')
        const ctx=new OffscreenCanvas(w,h).getContext('2d')
        ctx.drawImage(image,0,0)
        frames.push(ctx.getImageData(0,0,w,h).data)
      }finally{image.close()}
    }
    const {overlay,...stats}=detect(frames,w,h,threshold,minimum,span)
    const canvas=new OffscreenCanvas(w,h)
    canvas.getContext('2d').putImageData(new ImageData(overlay,w,h),0,0)
    self.postMessage({...stats,blob:await canvas.convertToBlob()})
  }catch(e){self.postMessage({error:e.message})}
}
