'use strict';
const $=id=>document.getElementById(id);
const video=$('video'), canvas=$('strip'), ctx=canvas.getContext('2d');
const start=$('start'), reset=$('reset'), download=$('download'), upload=$('upload');
const count=$('countdown'), status=$('status'), nameField=$('birthdayName');
const themes={
  ivory:{paper:'#f3e9d6',ink:'#24211d',accent:'#9f3d30'},
  noir:{paper:'#191817',ink:'#eee8d9',accent:'#eee8d9'},
  cherry:{paper:'#783b32',ink:'#f7e8d6',accent:'#f7e8d6'}
};
let theme='noir', stream=null, photos=[], busy=false, sessionDate=null, format='strip', backdrop='#e9e0d2', pattern='plain', filterMode='mono';
const output=$('output'), out=output.getContext('2d');
const formats={
  strip:{w:600,h:2400,label:'photo strip'},
  wallpaper:{w:1170,h:2532,label:'phone'},
  portrait:{w:1080,h:1920,label:'9-16'},
  landscape:{w:1920,h:1080,label:'16-9'},
  square:{w:1080,h:1080,label:'square'},
  post:{w:1080,h:1350,label:'4-5'}
};
const print=$('print'), printCtx=print.getContext('2d'), editor=$('editor');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const frame={x:27,w:546,h:512,gap:11,top:53};
function drawCover(context,source,x,y,w,h,mirror=false){
  const sw=source.videoWidth||source.naturalWidth||source.width, sh=source.videoHeight||source.naturalHeight||source.height;
  if (!sw||!sh) return;
  const r=Math.max(w/sw,h/sh), cropW=w/r,cropH=h/r;
  context.save(); context.translate(x+(mirror?w:0),y); if(mirror)context.scale(-1,1);
  context.filter='none';
  context.drawImage(source,(sw-cropW)/2,(sh-cropH)/2,cropW,cropH,0,0,w,h);
  context.restore();
}
function snapshot(source,mirror){
  const c=document.createElement('canvas');c.width=frame.w;c.height=frame.h;
  const photoCtx=c.getContext('2d');
  drawCover(photoCtx,source,0,0,c.width,c.height,mirror);
  // Keep the original color capture, and create a separate analog B&W version.
  const mono=document.createElement('canvas');mono.width=c.width;mono.height=c.height;
  const monoCtx=mono.getContext('2d');monoCtx.drawImage(c,0,0);
  const image=monoCtx.getImageData(0,0,c.width,c.height);
  for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){
    const i=(y*c.width+x)*4, dx=(x-c.width/2)/(c.width/2), dy=(y-c.height/2)/(c.height/2);
    const grain=(Math.random()-.5)*12, vignette=1-.07*(dx*dx+dy*dy);
    const lum=.2126*image.data[i]+.7152*image.data[i+1]+.0722*image.data[i+2];
    const v=((lum-128)*1.12+128)*vignette+grain;
    image.data[i]=image.data[i+1]=image.data[i+2]=v;
  }
  monoCtx.putImageData(image,0,0);
  return {original:c, mono};
}
function drawStrip(){
  const t=themes[theme]; ctx.fillStyle=t.paper;ctx.fillRect(0,0,600,2400);
  ctx.fillStyle=t.ink;ctx.font='15px "Courier New", monospace';ctx.textAlign='left';
  ctx.fillText('MAKE A WISH / BIRTHDAY EDITION',27,35);
  ctx.textAlign='right';ctx.fillText('✦',573,35);
  for(let i=0;i<4;i++){
    const y=frame.top+i*(frame.h+frame.gap);
    ctx.fillStyle=photos[i]?'#151514':(theme==='noir'?'#343330':'#d5cbb8');
    ctx.fillRect(frame.x,y,frame.w,frame.h);
    if(photos[i]) ctx.drawImage(photos[i][filterMode],frame.x,y);
    else{
      ctx.fillStyle=theme==='noir'?'#8d887f':'#948b7d';ctx.textAlign='center';
      ctx.font='italic 33px Georgia, serif';ctx.fillText('frame 0'+(i+1),300,y+260);
      ctx.strokeStyle=theme==='noir'?'#615e56':'#b4a793';ctx.strokeRect(frame.x+15,y+15,frame.w-30,frame.h-30);
    }
    ctx.fillStyle=photos[i]?'#e1d6be':t.ink;ctx.font='12px "Courier New", monospace';ctx.textAlign='right';
  }
  ctx.textAlign='center';ctx.fillStyle=t.ink;ctx.font = '64px "Berkshire Swash", Georgia, serif';ctx.fillText('Make a wish.',300,2228);
  const msg=nameField.value.trim()||'HAPPY BIRTHDAY!';
  ctx.font='bold 20px "Courier New", monospace';ctx.fillStyle=t.accent;ctx.fillText(msg.toUpperCase(),300,2270,520);
  const date=sessionDate||new Date(); const dateString=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('.');
  ctx.strokeStyle=t.ink;ctx.globalAlpha=.3;ctx.beginPath();ctx.moveTo(27,2292);ctx.lineTo(573,2292);ctx.stroke();ctx.globalAlpha=1;
  ctx.font='19px "Courier New", monospace';ctx.fillStyle=t.ink;ctx.fillText('✦  '+dateString+'  ✦',300,2332);
  ctx.font='13px "Courier New", monospace';
  printCtx.clearRect(0,0,600,2400);printCtx.drawImage(canvas,0,0);
  composeOutput();
}
function composeOutput(){
  const f=formats[format];
  if(output.width!==f.w||output.height!==f.h){output.width=f.w;output.height=f.h;}
  out.clearRect(0,0,f.w,f.h);
  if(format==='strip'){out.drawImage(canvas,0,0);}
  else{
    out.fillStyle=backdrop;out.fillRect(0,0,f.w,f.h);
    const size=Number($('patternSize').value)||65, color=$('patternColor').value||'#6f363a';
    out.fillStyle=color;
    if(pattern==='dots'){
      for(let y=size/2;y<f.h;y+=size)for(let x=size/2;x<f.w;x+=size){out.beginPath();out.arc(x,y,size*.14,0,Math.PI*2);out.fill();}
    }else if(pattern==='stripes'){
      for(let x=0;x<f.w;x+=size)out.fillRect(x,0,size*.35,f.h);
    }else if(pattern==='grid'){
      out.globalAlpha=.31;
      for(let y=0;y<f.h;y+=size*2)out.fillRect(0,y,f.w,size);
      for(let x=0;x<f.w;x+=size*2)out.fillRect(x,0,size,f.h);
      out.globalAlpha=1;
    }
    const scale=Number($('stripSize').value)/100, maxH=Math.min(f.h,f.w*4), h=maxH*scale,w=h/4;
    const x=(f.w-w)*Number($('stripHorizontal').value)/100;
    const y=(f.h-h)*Number($('stripPosition').value)/100;
    out.save();out.shadowColor='rgba(0,0,0,.24)';out.shadowBlur=22;out.shadowOffsetY=10;out.drawImage(canvas,x,y,w,h);out.restore();
  }
  $('sizeNote').textContent=f.w+' × '+f.h+' px · PNG';
  download.textContent='Download PNG ↓';
}

function update(){
  drawStrip();
  $('frameCounter').textContent=String(photos.length).padStart(2,'0')+' / 04';
  [...$('progress').children].forEach((el,i)=>el.classList.toggle('done',i<photos.length));
  $('openEditor').disabled=photos.length!==4||busy;
  document.querySelectorAll('.filter-choice').forEach(btn=>btn.disabled=busy);
  download.disabled=photos.length!==4||busy;
  reset.disabled=busy||photos.length===0;
}
function setBusy(value){
  busy=value;start.disabled=value;upload.disabled=value;$('uploadTrigger').disabled=value;update();
}
async function enable(){
  try{
    if(!navigator.mediaDevices?.getUserMedia) throw new Error('Camera requires HTTPS or localhost.');
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});
    video.srcObject=stream;await video.play();
    video.classList.add('ready');$('standby').hidden=true;$('liveDot').classList.add('live');$('cameraLabel').textContent='LIVE CAMERA';
    start.innerHTML='<span class="shutter-dot"></span> Start shooting';
    status.textContent='Ready! Four shots, three seconds to pose for each.';
  }catch(e){
    stopCamera();status.textContent='Camera unavailable. Allow access, or upload four photos below.';
  }
}
function stopCamera(){
  stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.classList.remove('ready');
  $('standby').hidden=false;$('liveDot').classList.remove('live');$('cameraLabel').textContent='CAMERA OFF';
  start.innerHTML='<span class="shutter-dot"></span> Enable camera';
}
function clear(){
  print.classList.remove('printed');$('trayMessage').hidden=false;
  photos=[];sessionDate=null;count.textContent='';update();if(stream){start.innerHTML='<span class="shutter-dot"></span> Start shooting';status.textContent='Ready for another round.';}else status.textContent='Enable your camera or upload four photos.';
}
start.addEventListener('click',async()=>{
  if(busy)return;
  if(!stream){setBusy(true);await enable();setBusy(false);return;}
  clear();setBusy(true);sessionDate=new Date();
  try{
    for(let i=0;i<4;i++){
      status.textContent='Photo '+(i+1)+' of 4 — strike a pose!';
      for(let n=3;n>=1;n--){count.textContent=n;await sleep(1000);}
      count.textContent='';if(!video.videoWidth)throw new Error('Camera stopped.');
      photos.push(snapshot(video,true));const flash=$('flash');flash.classList.remove('fire');void flash.offsetWidth;flash.classList.add('fire');
      update();await sleep(450);
    }
    status.textContent='Your photos are being delivered.';
    stopCamera();
    await deliverPrint();
  }catch(e){status.textContent='The camera stopped. Enable it again or upload photos.';stopCamera();}
  finally{count.textContent='';setBusy(false);}
});
async function deliverPrint(){
  drawStrip();$('trayMessage').hidden=true;
  print.classList.remove('printed');void print.offsetWidth;print.classList.add('printed');
  await sleep(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:1800);
  status.textContent='Your photos are ready. Customize and save your strip.';
}
document.querySelectorAll('.filter-choice').forEach(btn=>btn.addEventListener('click',()=>{
  if(busy)return;
  filterMode=btn.dataset.filter;
  $('viewfinder').classList.toggle('original-color',filterMode==='original');
  document.querySelectorAll('.filter-choice').forEach(b=>{
    const selected=b.dataset.filter===filterMode;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));
  });
  drawStrip();
}));
reset.addEventListener('click',clear);
$('uploadTrigger').addEventListener('click',()=>upload.click());
$('openEditor').addEventListener('click',()=>{if(photos.length===4&&!busy){drawStrip();editor.showModal();}});
$('closeEditor').addEventListener('click',()=>editor.close());
document.querySelectorAll('.style').forEach(btn=>btn.addEventListener('click',()=>{
  theme=btn.dataset.theme;
  document.querySelectorAll('.style').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});
  drawStrip();
}));
nameField.addEventListener('input',drawStrip);
document.querySelectorAll('.format').forEach(btn=>btn.addEventListener('click',()=>{
  format=btn.dataset.format;
  document.querySelectorAll('.format').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});
  $('backgroundOptions').hidden=format==='strip';
  if(format==='wallpaper'){$('stripSize').value=72;$('stripPosition').value=88;}else{$('stripSize').value=78;$('stripPosition').value=50;}
  $('stripHorizontal').value=50;composeOutput();
}));
document.querySelectorAll('.bg-choice').forEach(btn=>btn.addEventListener('click',()=>{
  backdrop=btn.dataset.bg;$('backgroundColor').value=backdrop;
  document.querySelectorAll('.bg-choice').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});
  composeOutput();
}));
$('backgroundColor').addEventListener('input',()=>{
  backdrop=$('backgroundColor').value;
  document.querySelectorAll('.bg-choice').forEach(b=>{b.classList.toggle('active',b.dataset.bg===backdrop);b.setAttribute('aria-pressed',String(b.dataset.bg===backdrop));});composeOutput();
});
document.querySelectorAll('.pattern').forEach(btn=>btn.addEventListener('click',()=>{
  pattern=btn.dataset.pattern;
  document.querySelectorAll('.pattern').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn));});
  $('patternSettings').hidden=pattern==='plain';composeOutput();
}));
['patternSize','patternColor','stripSize','stripPosition','stripHorizontal'].forEach(id=>$(id).addEventListener('input',composeOutput));
upload.addEventListener('change',async()=>{
  const files=Array.from(upload.files||[]);upload.value='';
  if(files.length!==4){status.textContent='Please select exactly four photos.';return;}
  setBusy(true);
  try{
    const loaded=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(file),img=new Image();
      img.onload=()=>{const shot=snapshot(img,false);URL.revokeObjectURL(url);resolve(shot);};
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Could not open image'));};img.src=url;
    })));
    photos=loaded;sessionDate=new Date();status.textContent='Your photos are being delivered.';if(stream)stopCamera();await deliverPrint();
  }catch(e){status.textContent='Could not read one of those photos. Try another set.';}
  finally{setBusy(false);}
});
download.addEventListener('click',()=>{
  if(photos.length!==4||busy)return;
  drawStrip();output.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='make-a-wish-'+format+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  },'image/png');
});
$('share').addEventListener('click',async()=>{
  if(location.protocol==='file:'){status.textContent='Publish this booth to share its public link.';return;}
  try{
    if(navigator.share){await navigator.share({title:'Make a Wish — Birthday Photobooth',url:location.href});}
    else{await navigator.clipboard.writeText(location.href);status.textContent='Booth link copied!';}
  }catch(e){if(e.name!=='AbortError')status.textContent='Copy the page URL to share the booth.';}
});
window.addEventListener('pagehide',()=>stream?.getTracks().forEach(t=>t.stop()));
update();
if (document.fonts) {
    document.fonts.load('64px "Berkshire Swash"')
        .then(drawStrip);
}
