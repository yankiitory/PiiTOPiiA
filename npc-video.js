// Decode the packed color/matte video without depending on a WebGL context.
export function connectNpcVideo(canvas,video){
 const size=720;canvas.width=canvas.height=size;
 const output=canvas.getContext('2d');
 const buffer=document.createElement('canvas');buffer.width=size;buffer.height=size*2;
 const context=buffer.getContext('2d',{willReadFrequently:true});
 let frame=0,last=-1,stopped=false;
 function draw(){
   if(stopped)return;
   if(video.readyState>=2&&video.currentTime!==last){
     last=video.currentTime;
     context.drawImage(video,0,0,size,size*2);
     const color=context.getImageData(0,0,size,size),matte=context.getImageData(0,size,size,size);
     for(let i=3;i<color.data.length;i+=4){
       const alpha=Math.max(0,Math.min(1,(matte.data[i-3]/255-.018)/.966));
       color.data[i]=Math.round(alpha*alpha*(3-2*alpha)*255);
     }
     output.putImageData(color,0,0);
   }
   frame=requestAnimationFrame(draw);
 }
 draw();return()=>{stopped=true;cancelAnimationFrame(frame);};
}
