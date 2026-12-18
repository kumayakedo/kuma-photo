'use strict';
const $=id=>document.getElementById(id), video=$('video'), preview=$('preview'), view=$('view'), ctx=preview.getContext('2d',{willReadFrequently:true});
const L=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`, P=d=>`<path d="${d}"/>`, E=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`, R=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`, cross=(x,y)=>L(x-3,y,x+3,y)+L(x,y-3,x,y+3), h=y=>L(0,y,100,y), v=x=>L(x,0,x,100), grid=(a,b)=>a.map(v).join('')+b.map(h).join('');
const guides=[];function g(cat,name,art,tip){guides.push({cat,name,art,tip});}
g('基本','なし','','自由に撮影しましょう。');
const custom={cat:'自作',name:'自作ガイド',art:'',tip:'2点タップで線を追加。自作ガイドは端末内に保存。'};guides.push(custom);
const filters=[['Original',0,0,0,0,0],['Soft Film',5,-12,-10,12,7],['Golden Hour',5,8,-8,30,4],['Cool Blue',0,-8,9,-28,3],['Vintage',-4,-28,-12,24,14],['Cinema',-5,-15,22,-12,4],['Milk',12,-22,-22,6,10],['Coffee',-7,-18,4,35,10],['Ocean',3,18,10,-35,0],['Forest',-3,8,12,-9,3],['Peach',9,-7,-11,23,7],['Dusty Rose',4,-30,-4,12,12],['Night',-18,-12,25,-15,0],['High Key',19,-5,-8,0,2],['Low Key',-14,-8,22,0,0],['Mono',0,-100,13,0,0],['Soft Mono',7,-100,-16,0,12],['Sepia',2,-100,-8,40,12],['Retro Pop',4,32,18,8,0],['Clear',4,10,12,0,0],['Matte',-2,-16,-18,0,22]];
let stream=null, source=null, cameraWanted=false, suspendedCamera=null, requestedDevice=null, requestedZoom=1, requestedBaseline=null, cameraPending=false, captureGeneration=0, facing='environment', aspect=3/4, ratioIndex=0, timerIndex=0, filterIndex=0, guideIndex=0, category='基本', drawing=false, firstPoint=null, customLines=[], lastTime=0, busy=false, resultFile=null, resultURL=null, refURL=null, starting=0;
const ratios=[['3:4',3/4,'標準・縦'],['4:5',4/5,'SNS投稿'],['9:16',9/16,'ストーリー'],['2:3',2/3,'ポートレート'],['1:1',1,'正方形'],['4:3',4/3,'標準・横'],['3:2',3/2,'写真・横'],['16:9',16/9,'ワイド'],['5:4',5/4,'横投稿'],['元画像',null,'センサー・元写真']], timers=[0,3,5,10], adjustDefs=[['明るさ',-50,50],['彩度',-100,100],['コントラスト',-60,60],['色温度',-60,60],['フェード',0,40]], adjustments=[0,0,0,0,0];
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
let storageWarningAt=-Infinity;
function save(key,val){
 try{localStorage.setItem(key,JSON.stringify(val));return true}
 catch{
  const message='端末内への保存ができませんでした。空き容量やSafariの設定を確認してください。';
  status(message);
  if(Date.now()-storageWarningAt>5000){storageWarningAt=Date.now();alert(message)}
  return false;
 }
}
const storedLines=load('lf-lines',[]);
customLines=(Array.isArray(storedLines)?storedLines:[]).filter(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isFinite));
function status(s){$('status').textContent=s}function button(text,fn,selected=false){const b=document.createElement('button');b.textContent=text;b.onclick=fn;if(selected)b.classList.add('selected');return b}
function artFor(item){return item===custom?customLines.map(a=>L(...a)).join(''):item.art}function svgArt(art){return `<g stroke="#fff" stroke-width="1.25" fill="none" stroke-linecap="round" stroke-linejoin="round">${art}</g>`}function refreshGuide(){const item=guides[guideIndex];$('guide').innerHTML=svgArt(artFor(item))+(firstPoint?`<circle cx="${firstPoint[0]}" cy="${firstPoint[1]}" r="1.8" fill="#e4d5a0"/>`:'');$('guideLabel').textContent=item.name;$('guideLabel').hidden=item.name==='なし';$('tip').textContent=item.tip;}
function renderGuides(){const cats=$('categories');cats.replaceChildren(...[...new Set(guides.filter(a=>a.cat!=='撮影シーン').map(a=>a.cat))].map(c=>button(c,()=>{category=c;renderGuides()},c===category)));const list=$('guideList');list.replaceChildren();guides.forEach((item,i)=>{if(item.cat!==category)return;const b=button('',()=>{guideIndex=i;drawing=false;firstPoint=null;view.classList.remove('drawing');refreshGuide();renderGuides()},i===guideIndex);b.innerHTML=`<svg class="tile-art" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 75 L30 35 L51 63 L72 22 L100 70 V100 H0Z" fill="#718075"/>${item.cat==='撮影シーン'?artFor(item):svgArt(artFor(item))}</svg>`;const label=document.createElement('span');label.textContent=item.name;b.append(label);list.append(b)});refreshGuide()}
function coefficients(f=filters[filterIndex],s=Number($('strength').value)/100,adj=adjustments){return f.slice(1).map((v,i)=>v*s+adj[i])}
function colorize(c,w,h,params){if(params.every(v=>v===0))return;const [br,sa,co,te,fa]=params, b=br*2.55, sat=Math.max(0,1+sa/100), cont=Math.max(.1,1+co/100), fade=Math.max(0,Math.min(.45,fa/100)), warm=te*.8;const block=Math.max(1,Math.floor(1048576/w));for(let y=0;y<h;y+=block){const image=c.getImageData(0,y,w,Math.min(block,h-y)),d=image.data;for(let i=0;i<d.length;i+=4){let r=d[i],g=d[i+1],bl=d[i+2],l=.2126*r+.7152*g+.0722*bl;r=(l+(r-l)*sat-128)*cont+128+b+warm;g=(l+(g-l)*sat-128)*cont+128+b+warm*.13;bl=(l+(bl-l)*sat-128)*cont+128+b-warm;d[i]=r*(1-fade)+128*fade;d[i+1]=g*(1-fade)+128*fade;d[i+2]=bl*(1-fade)+128*fade}c.putImageData(image,0,y)}}
function renderFilters(){const list=$('filterList');if(list.children.length===filters.length){Array.from(list.children).forEach((b,i)=>{b.classList.toggle('selected',i===filterIndex);b.setAttribute('aria-pressed',String(i===filterIndex))});return}list.replaceChildren();filters.forEach((f,i)=>{const b=button('',()=>{filterIndex=i;renderFilters();redraw()},i===filterIndex),cv=document.createElement('canvas');cv.width=90;cv.height=65;cv.className='tile-art';const c=cv.getContext('2d',{willReadFrequently:true}),grad=c.createLinearGradient(0,0,0,65);grad.addColorStop(0,'#a8c5cf');grad.addColorStop(1,'#e8cf9c');c.fillStyle=grad;c.fillRect(0,0,90,65);c.fillStyle='#f9dfaa';c.beginPath();c.arc(67,16,9,0,7);c.fill();c.fillStyle='#627b61';c.beginPath();c.moveTo(0,48);c.lineTo(26,20);c.lineTo(53,48);c.lineTo(73,28);c.lineTo(90,46);c.lineTo(90,65);c.lineTo(0,65);c.fill();colorize(c,90,65,f.slice(1));b.append(cv);const label=document.createElement('span');label.textContent=f[0];b.append(label);b.setAttribute('aria-pressed',String(i===filterIndex));list.append(b)})}
function renderAdjust(){const root=$('adjustments');root.replaceChildren();adjustDefs.forEach(([name,min,max],i)=>{const label=document.createElement('label');label.className='range';label.append(name);const o=document.createElement('output');o.textContent=adjustments[i];const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.value=adjustments[i];input.oninput=()=>{adjustments[i]=Number(input.value);o.textContent=input.value;redraw()};label.append(o,input);root.append(label)})}
function dimensions(s){return !s?[0,0]:s===video?[video.videoWidth,video.videoHeight]:[s.naturalWidth,s.naturalHeight]}
function centeredCrop(w,h,a,z=1){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!Number.isFinite(a)||a<=0)return null;
 z=Math.max(1,Number.isFinite(z)?z:1);const cw=Math.min(w,h*a)/z,ch=Math.min(h,w/a)/z;
 return [(w-cw)/2,(h-ch)/2,cw,ch];
}
function crop(s,a,z=typeof digitalZoom==='number'?digitalZoom:1){return centeredCrop(...dimensions(s),a,z)}
function outputSize(c,maxSize=4096,maxPixels=Infinity){
 const scale=Math.min(1,maxSize/Math.max(c[2],c[3]),Math.sqrt(maxPixels/(c[2]*c[3])));
 return [Math.max(1,Math.round(c[2]*scale)),Math.max(1,Math.round(c[3]*scale))]
}
function draw(target,s,maxSize,mirror,config={}){
 const c=config.crop??crop(s,config.aspect??aspect,config.zoom??(typeof digitalZoom==='number'?digitalZoom:1));if(!c)return false;
 const [w,h]=outputSize(c,maxSize,config.maxPixels??Infinity);if(target.width!==w)target.width=w;if(target.height!==h)target.height=h;
 const t=target===preview?ctx:target.getContext('2d',{willReadFrequently:true});t.save();
 try{if(mirror){t.translate(w,0);t.scale(-1,1)}t.drawImage(s,...c,0,0,w,h)}finally{t.restore()}
 colorize(t,w,h,config.params??coefficients());return true;
}
let capturingPhoto=false,previewLimit=960,previewInterval=38,previewBusyCost=0,previewLastFrame=-1,previewRaf=0;
function previewVisible(){return !document.hidden&&!$('cameraPage').hidden&&!$('result').open&&!capturingPhoto}
function liveOriginal(){return source===video&&coefficients().every(v=>v===0)}
function updatePreviewSurface(){
 const native=liveOriginal();video.classList.toggle('live-preview',native);preview.classList.toggle('native-hidden',native);
 if(native)video.style.transform='scale('+((facing==='user'?-1:1)*digitalZoom)+','+digitalZoom+')';
 else video.style.transform='';
}
function drawPreview(){
 updatePreviewSurface();
 if(!source||!previewVisible()||liveOriginal())return;
 try{
  const t=performance.now(),preferred=Math.max(560,Math.min(1080,Math.round(Math.max(view.clientWidth,view.clientHeight)*Math.min(window.devicePixelRatio||1,2))));
  draw(preview,source,Math.min(previewLimit,preferred),source===video&&facing==='user');
  if(source===video){const cost=performance.now()-t;previewBusyCost=previewBusyCost*.8+cost*.2;
   if(previewBusyCost>23){previewLimit=Math.max(480,Math.round(previewLimit*.86));previewInterval=Math.min(80,Math.max(38,previewBusyCost*2))}
   else if(previewBusyCost<10){previewLimit=Math.min(1080,previewLimit+20);previewInterval=38}
  }
 }catch(e){status('プレビューエラー：'+e.message)}
}
function previewNeedsFrames(){return source===video&&previewVisible()&&!liveOriginal()&&video.readyState>=2}
function stopPreviewLoop(){if(previewRaf)cancelAnimationFrame(previewRaf);previewRaf=0;previewLastFrame=-1}
function ensurePreviewLoop(){if(!previewRaf&&source===video&&previewVisible()&&!liveOriginal())previewRaf=requestAnimationFrame(loop)}
function loop(t){
 previewRaf=0;if(!previewNeedsFrames())return;
 if(t-lastTime>=previewInterval&&video.currentTime!==previewLastFrame){lastTime=t;previewLastFrame=video.currentTime;drawPreview()}
 ensurePreviewLoop()
}
function redraw(){drawPreview();if(liveOriginal())stopPreviewLoop();else ensurePreviewLoop()}
function layout(){if(ratios[ratioIndex][1]===null&&source){const [sw,sh]=dimensions(source);if(sw&&sh)aspect=sw/sh}const stage=$('frameStage');if(stage.clientWidth>0&&stage.clientHeight>0){const w=Math.min(stage.clientWidth,stage.clientHeight*aspect);view.style.width=w+'px';view.style.height=w/aspect+'px';view.style.maxHeight='none';}redraw();refreshGuide()}window.addEventListener('resize',layout);layout();
function stopCamera(){
 stopPreviewLoop();if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
 if(source===video)source=null;
}
function setMode(s){source=s;$('empty').hidden=!!s;$('mode').textContent=s===video?'CAMERA':s?'EDIT':'CAMERA';$('flip').disabled=s!==video;previewBusyCost=0;previewLimit=960;previewInterval=38;redraw()}
function cameraPageVisible(){return !$('cameraPage').hidden&&!document.hidden}
function cameraIntentOff(){cameraWanted=false;suspendedCamera=null;cameraPending=false}
function suspendCamera(){
 if(!cameraWanted||(!stream&&!cameraPending))return;
 let device=requestedDevice;try{device=stream?.getVideoTracks()[0]?.getSettings?.().deviceId||device}catch{}
 suspendedCamera={device,zoom:source===video&&typeof shownZoom==='number'?shownZoom:requestedZoom,base:source===video&&typeof zoomBase==='number'?zoomBase:requestedBaseline};
 ++starting;cameraPending=false;stopCamera();setMode(null);
}
function resumeCamera(){
 if(!cameraWanted||!suspendedCamera||cameraPending||importPending||!cameraPageVisible()||$('result').open||busy)return;
 const next=suspendedCamera;suspendedCamera=null;startCamera(next.device,next.zoom,true,next.base);
}
async function startCamera(deviceId=null,restoreZoom=1,resuming=false,baseline=null){
 if(busy||!cameraPageVisible())return;
 ++importTicket;importPending=false;deviceId=typeof deviceId==='string'&&deviceId?deviceId:null;
 const id=++starting;cameraWanted=true;cameraPending=true;suspendedCamera=null;requestedDevice=deviceId;requestedZoom=restoreZoom;requestedBaseline=resuming?baseline:null;
 stopCamera();setMode(null);
 if(!navigator.mediaDevices?.getUserMedia){cameraIntentOff();status('カメラにはHTTPSが必要です。写真を読み込むこともできます。');return}
 status('カメラの許可を確認しています…');
 const lens=deviceId?{deviceId:{exact:deviceId}}:{facingMode:{ideal:facing}};
 try{
  let st;
  try{st=await navigator.mediaDevices.getUserMedia({audio:false,video:{...lens,width:{ideal:3840},height:{ideal:2880},frameRate:{ideal:30,max:30}}})}
  catch(e){
   if(id!==starting)return;
   if(resuming&&deviceId&&['NotFoundError','OverconstrainedError'].includes(e.name)){
    requestedBaseline=null;
    st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing},width:{ideal:3840},height:{ideal:2880},frameRate:{ideal:30,max:30}}});
   }else{
    if(!['OverconstrainedError','NotReadableError','AbortError'].includes(e.name))throw e;
    st=await navigator.mediaDevices.getUserMedia({audio:false,video:{...lens,width:{ideal:1920},height:{ideal:1440},frameRate:{ideal:30}}});
   }
  }
  if(id!==starting){st.getTracks().forEach(t=>t.stop());return}
  stream=st;const track=st.getVideoTracks()[0],settings=track?.getSettings?.()||{};
  if(settings.facingMode==='user'||settings.facingMode==='environment')facing=settings.facingMode;
  requestedDevice=settings.deviceId||deviceId;
  track?.addEventListener?.('ended',()=>{if(stream!==st)return;++starting;cameraIntentOff();stopCamera();setMode(null);status('カメラが停止しました。もう一度起動してください。')});
  video.srcObject=st;await video.play();if(id!==starting)return;
  if(!cameraPageVisible()){suspendCamera();return}
  cameraPending=false;setMode(video);
  if(typeof applyZoom==='function'&&(restoreZoom!==1||Math.abs(shownZoom-1)>.001))await applyZoom(restoreZoom);
  if(id!==starting)return;
  requestedZoom=typeof shownZoom==='number'?shownZoom:1;
  status('撮影できます。白いボタンで書き出し。');
  if(typeof wakeAI==='function')wakeAI();
 }catch(e){
  if(id!==starting)return;cameraIntentOff();stopCamera();setMode(null);
  status('カメラを起動できません（'+e.name+'）。Safariの許可を確認するか写真を読み込んでください。');
 }
}
function readImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('画像形式を読み込めません。JPEG等をお試しください。'))};img.src=url})}

let importTicket=0,importPending=false;
async function importPhoto(file){
 if(!file||busy)return;const ticket=++importTicket;importPending=true;
 try{const img=await readImage(file);if(ticket!==importTicket||$('cameraPage').hidden||busy)return;
  ++starting;cameraIntentOff();stopCamera();if(typeof stopAI==='function')stopAI();setMode(img);status('写真編集モード。シャッターで加工画像を書き出します。')
 }catch(e){if(ticket===importTicket)status(e.message)}finally{if(ticket===importTicket){importPending=false;resumeCamera()}}
}
$('start').onclick=()=>startCamera();$('backCamera').onclick=()=>startCamera();$('flip').onclick=()=>{if(busy)return;facing=facing==='environment'?'user':'environment';startCamera()};$('fallback').onclick=()=>$('captureInput').click();$('import').onclick=()=>$('photoInput').click();for(const id of ['photoInput','captureInput'])$(id).onchange=()=>{importPhoto($(id).files[0]);$(id).value=''};
$('ratio').onclick=()=>{ratioIndex=(ratioIndex+1)%ratios.length;aspect=ratios[ratioIndex][1];$('ratio').textContent=ratios[ratioIndex][0];layout()};$('timer').onclick=()=>{timerIndex=(timerIndex+1)%timers.length;$('timer').textContent='タイマー '+(timers[timerIndex]?timers[timerIndex]+'秒':'OFF')};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{for(const x of document.querySelectorAll('[data-tab]')){x.classList.toggle('selected',x===b);$(x.dataset.tab).hidden=x!==b}};
$('strength').oninput=()=>{$('strengthValue').textContent=$('strength').value+'%';redraw()};$('reset').onclick=()=>{adjustments.fill(0);renderAdjust();redraw()};
let referenceEpoch=0,pendingReferenceURL=null;
function clearReference(){
 ++referenceEpoch;if(pendingReferenceURL)URL.revokeObjectURL(pendingReferenceURL);pendingReferenceURL=null;
 if(refURL)URL.revokeObjectURL(refURL);refURL=null;const im=$('reference');im.onload=null;im.onerror=null;im.hidden=true;im.removeAttribute('src');
 if($('sceneExample'))$('sceneExample').textContent='お手本を重ねる';
}
function displayReference(blob){
 if(!blob)return;clearReference();const token=referenceEpoch,url=URL.createObjectURL(blob),im=$('reference');pendingReferenceURL=url;
 im.onload=()=>{if(token!==referenceEpoch)return;pendingReferenceURL=null;refURL=url;im.hidden=false;const b=$('sceneExample');if(b)b.textContent='お手本を解除'};
 im.onerror=()=>{if(token!==referenceEpoch)return;clearReference();status('お手本画像を読み込めません。')};im.src=url;
}
$('pickRef').onclick=()=>$('refInput').click();$('refInput').onchange=()=>{const f=$('refInput').files[0];$('refInput').value='';if(f){if(typeof sceneRefTicket==='number')++sceneRefTicket;displayReference(f)}};
$('removeRef').onclick=()=>{if(typeof sceneRefTicket==='number')++sceneRefTicket;clearReference()};
function overlayStyle(){
 const percent=Number($('opacity').value),opacity=String(percent/100),lineOpacity=String(drawing?Math.max(.65,percent/100):percent/100);
 $('reference').style.opacity=opacity;$('guide').style.opacity=lineOpacity;$('guideLabel').style.opacity=drawing?lineOpacity:opacity;
}
function setOverlayOpacity(value,persist=false){
 const n=Number(value),percent=Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n))):40;
 $('opacity').value=String(percent);$('opacityValue').textContent=percent+'%';overlayStyle();if(persist)save('kuma-overlay-opacity',percent);
}
setOverlayOpacity(load('kuma-overlay-opacity',40));$('opacity').oninput=()=>setOverlayOpacity($('opacity').value);$('opacity').onchange=()=>setOverlayOpacity($('opacity').value,true);
$('customGuide').onclick=()=>{if(busy)return;if(!source){status('先にカメラを起動するか写真を開いてください。');return}drawing=!drawing;firstPoint=null;view.classList.toggle('drawing',drawing);category='自作';guideIndex=guides.indexOf(custom);renderGuides();$('customGuide').textContent=drawing?'線の追加を終了':'自作ガイド（線を追加）';status(drawing?'画面を2点タップして線を追加。':'自作ガイドを選択中。')};$('guide').addEventListener('pointerdown',e=>{if(!drawing||busy)return;const r=$('guide').getBoundingClientRect(),p=[Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))];if(firstPoint){customLines.push([...firstPoint,...p]);firstPoint=null;save('lf-lines',customLines)}else firstPoint=p;refreshGuide()});$('clearGuide').onclick=()=>{if(busy||!customLines.length&&!firstPoint)return;if(customLines.length&&!confirm('保存した自作ガイドの線をすべて消しますか？'))return;customLines=[];firstPoint=null;save('lf-lines',[]);refreshGuide();renderGuides()};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const lockIds=['cameraBack','ratio','flip','aiToggle','sceneInfo','filterQuick','settingsQuick','zoomMore','lensSelect','zoomRange','shutter'];
let captureDisabled=[];
function lockCapture(){
 captureDisabled=[...lockIds.map($),...document.querySelectorAll('[data-zoom]'),...document.querySelectorAll('[data-guide-mode]')].map(el=>[el,el.disabled]);
 for(const [el] of captureDisabled)el.disabled=true;
}
function unlockCapture(){
 for(const [el,was] of captureDisabled)el.disabled=was;captureDisabled=[];$('flip').disabled=source!==video;
 if(typeof syncZoom==='function')syncZoom();
}
// Still photography uses the active track, never uploads images, and never changes camera zoom.
// Keep a compressed backup of the precise video frame in case the browser cannot return a still.
const STILL_MAX_PIXELS=16000000,STILL_MAX_EDGE=8192,STILL_REQUEST_MAX_PIXELS=16000000;
const stillSessions=new WeakMap();
let captureAbort=null;
function captureError(name,message){const e=Error(message);e.name=name;return e}
function captureCancelled(){return captureError('AbortError','撮影を中止しました')}
function assertCapture(signal){if(signal.aborted)throw captureCancelled()}
function captureWithin(work,ms,signal,label){
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(captureCancelled());return}
  let done=false,timer;
  function finish(fn,value){if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',onAbort);fn(value)}
  function onAbort(){finish(reject,captureCancelled())}
  signal.addEventListener('abort',onAbort,{once:true});
  timer=setTimeout(()=>finish(reject,captureError('TimeoutError',label+'に時間がかかっています')),ms);
  try{Promise.resolve(work()).then(v=>finish(resolve,v),e=>finish(reject,e))}catch(e){finish(reject,e)}
 });
}
function getStillSession(track){
 if(!track||track.readyState!=='live'||typeof globalThis.ImageCapture!=='function')return null;
 let session=stillSessions.get(track);if(session)return session;
 try{
  const camera=new globalThis.ImageCapture(track);
  if(typeof camera.takePhoto!=='function')return null;
  session={camera,caps:null,capsKey:null,defaultOnly:false,disabled:false};
  stillSessions.set(track,session);return session;
 }catch{return null}
}
function stillResolutionSettings(caps){
 const width=Number(caps?.imageWidth?.max),height=Number(caps?.imageHeight?.max);
 if(!(width>0&&height>0&&Number.isFinite(width)&&Number.isFinite(height)))return {};
 const scale=Math.min(1,Math.sqrt(STILL_REQUEST_MAX_PIXELS/(width*height)),STILL_MAX_EDGE/Math.max(width,height));
 function fit(range,n){
  const min=Math.max(1,Number(range.min)||1),max=Number(range.max),step=Number(range.step);
  n=Math.max(min,Math.min(max,n));
  if(Number.isFinite(step)&&step>0)n=min+Math.floor((n-min)/step+1e-7)*step;
  return Math.max(1,Math.round(Math.min(max,n)));
 }
 const opts={imageWidth:fit(caps.imageWidth,width*scale),imageHeight:fit(caps.imageHeight,height*scale)};
 // If minimum sizes are very large, let the UA pick its own default instead.
 return opts.imageWidth*opts.imageHeight>STILL_REQUEST_MAX_PIXELS*1.01?{}:opts;
}
async function takeStill(track,session,config,signal){
 assertCapture(signal);
 const camera=session.camera,key=config.videoSize.join('x')+':'+String(track.getSettings?.().zoom??1);
 let options={};
 if(!session.defaultOnly&&typeof camera.getPhotoCapabilities==='function'){
  if(session.capsKey!==key){
   try{session.caps=await captureWithin(()=>camera.getPhotoCapabilities(),650,signal,'静止画の準備');session.capsKey=key}
   catch(e){assertCapture(signal);session.caps=null;session.capsKey=key}
  }
  options=stillResolutionSettings(session.caps);if(session.caps?.fillLightMode?.includes('off'))options.fillLightMode='off';
 }
 assertCapture(signal);
 session.inFlight=true;
 try{
  // Trigger at most one exposure for this shutter press; no retry after an ambiguous failure.
  const blob=await captureWithin(()=>Object.keys(options).length?camera.takePhoto(options):camera.takePhoto(),6200,signal,'静止画の撮影');
  if(!blob||!Number.isFinite(blob.size)||blob.size<=0||blob.size>64*1024*1024)throw Error('静止画データを取得できません');
  return {blob,reason:null};
 }catch(e){
  assertCapture(signal);
  if(e?.name==='TimeoutError'){session.disabled=true;return {blob:null,reason:'応答なし',restart:true}}
  if(e?.name==='NotSupportedError'&&!Object.keys(options).length)session.disabled=true;
  if(Object.keys(options).length)session.defaultOnly=true;
  return {blob:null,reason:'取得失敗'};
 }finally{session.inFlight=false}
}
function decodeStill(blob,signal){
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(captureCancelled());return}
  let done=false,timer;const img=new Image(),url=URL.createObjectURL(blob);
  function finish(error){
   if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',onAbort);
   img.onload=null;img.onerror=null;URL.revokeObjectURL(url);
   if(error){img.removeAttribute?.('src');reject(error)}else resolve(img);
  }
  function onAbort(){finish(captureCancelled())}
  signal.addEventListener('abort',onAbort,{once:true});
  timer=setTimeout(()=>finish(captureError('TimeoutError','静止画の読み込みに時間がかかっています')),3500);
  img.onerror=()=>finish(Error('静止画を読み込めません'));
  img.onload=()=>{const [w,h]=dimensions(img);finish(w>0&&h>0&&w*h<=64000000?null:Error('画像サイズが大きすぎます'))};
  img.src=url;
 });
}
function stillCrop(img,config){
 const [w,h]=dimensions(img),[vw,vh]=config.videoSize;
 if(!(w>0&&h>0&&vw>0&&vh>0))return null;
 const pv=vw/vh,photo=w/h;
 // HTMLImageElement applies EXIF orientation. Never guess a 90-degree rotation if it still disagrees.
 if((pv>1.05&&photo<.95)||(pv<.95&&photo>1.05))return null;
 // First approximate the video field of view within the photo, then apply the identical selected
 // ratio and residual digital zoom. Video stabilization / lens processing can still differ.
 const field=centeredCrop(w,h,pv,1);if(!field)return null;
 const next=centeredCrop(field[2],field[3],config.aspect,config.zoom);if(!next)return null;
 return [field[0]+next[0],field[1]+next[1],next[2],next[3]];
}
function freeCaptureCanvas(canvas){if(canvas){canvas.width=1;canvas.height=1}}
async function encodeCaptureCanvas(canvas,signal,quality=.94){
 const width=canvas.width,height=canvas.height;
 try{
  const blob=await captureWithin(()=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality)),6500,signal,'写真の保存');
  if(!blob||!blob.size||blob.type!=='image/jpeg')throw Error('JPEG画像を保存できません');
  return {blob,width,height};
 }finally{freeCaptureCanvas(canvas)}
}
async function frameCapture(original,config,signal,tag='従来方式',reason=''){
 const c=document.createElement('canvas');
 try{
  assertCapture(signal);
  if(!draw(c,original,4096,config.mirror,config))throw Error('カメラ映像が準備中です');
  const result=await encodeCaptureCanvas(c,signal);
  return {...result,tag,reason};
 }finally{freeCaptureCanvas(c)}
}
async function captureStillOrFrame(config,signal){
 const track=stream?.getVideoTracks()[0],session=getStillSession(track);
 if(!session||session.disabled)return frameCapture(video,config,signal,'従来方式',typeof globalThis.ImageCapture==='function'?'静止画API利用不可':'静止画API非対応');
 let backup=null,backupCanvas=document.createElement('canvas'),nativeResult=null,stillImage=null;
 try{
  assertCapture(signal);
  try{if(!draw(backupCanvas,video,4096,config.mirror,{...config,params:[0,0,0,0,0]})){freeCaptureCanvas(backupCanvas);backupCanvas=null}}
  catch{freeCaptureCanvas(backupCanvas);backupCanvas=null}
  status('静止画APIで撮影しています…');
  // Start the still request before processing the fallback. Hold only compressed fallback bytes
  // while decoding the native photo, to limit memory on a mobile browser.
  const nativeTask=takeStill(track,session,config,signal).then(result=>({result}),error=>({error}));
  if(backupCanvas){
   try{colorize(backupCanvas.getContext('2d',{willReadFrequently:true}),backupCanvas.width,backupCanvas.height,config.params);backup=await encodeCaptureCanvas(backupCanvas,signal)}
   catch(e){if(signal.aborted){await nativeTask;throw e}}
   finally{freeCaptureCanvas(backupCanvas);backupCanvas=null}
  }
  const response=await nativeTask;assertCapture(signal);
  nativeResult=response.error?{blob:null,reason:'取得失敗'}:response.result;
  if(nativeResult.blob){
   status('静止画を保存用に処理しています…');
   try{
    stillImage=await decodeStill(nativeResult.blob,signal);assertCapture(signal);
    const inputSize=dimensions(stillImage),rect=stillCrop(stillImage,config);
    nativeResult.inputSize=inputSize;
    if(!rect){nativeResult.reason='向きが不一致'}
    else if(backup&&outputSize(rect,STILL_MAX_EDGE,STILL_MAX_PIXELS).reduce((a,b)=>a*b,1)<backup.width*backup.height*.75){
     // A browser can expose ImageCapture yet return a very small still. Don't replace a
     // substantially higher-resolution frame with that smaller image.
     nativeResult.reason='静止画の解像度不足';
    }else{
     const canvas=document.createElement('canvas');
     try{
      if(!draw(canvas,stillImage,STILL_MAX_EDGE,config.mirror,{...config,crop:rect,maxPixels:STILL_MAX_PIXELS}))throw Error('静止画を処理できません');
      // Native imagery is re-encoded once after crop/filter, so original location metadata is not exported.
      const result=await encodeCaptureCanvas(canvas,signal,.97);
      return {...result,tag:'静止画API',inputSize};
     }finally{freeCaptureCanvas(canvas)}
    }
   }catch(e){assertCapture(signal);nativeResult.reason=nativeResult.reason||'画像処理失敗'}
   finally{if(stillImage){stillImage.removeAttribute?.('src');stillImage=null}}
  }
  assertCapture(signal);
  if(!backup)throw Error('写真を取得できませんでした。もう一度撮影してください。');
  // A timed-out native request may still be using the camera. Release that track and resume
  // only after the confirmation screen is closed; don't start another native capture on it.
  if(nativeResult.restart&&stream?.getVideoTracks()[0]===track)suspendCamera();
  return {...backup,tag:'従来方式',reason:nativeResult.reason||'静止画API利用不可',attemptSize:nativeResult.inputSize};
 }finally{
  freeCaptureCanvas(backupCanvas);
  if(stillImage)stillImage.removeAttribute?.('src');
 }
}
function cancelCapture(){if(busy){++captureGeneration;captureAbort?.abort();$('countdown').hidden=true}}
function clearResult(){
 if(resultURL)URL.revokeObjectURL(resultURL);resultURL=null;resultFile=null;$('resultImage').removeAttribute('src');$('download').removeAttribute('href');$('captureInfo').textContent='';
}
$('shutter').onclick=async()=>{
 if(busy)return;if(!source){startCamera();return}
 const token=++captureGeneration,original=source,config={aspect,zoom:typeof digitalZoom==='number'?digitalZoom:1,params:coefficients(),mirror:source===video&&facing==='user'};
 const controller=new AbortController(),signal=controller.signal;captureAbort=controller;
 busy=true;lockCapture();
 try{
  const delay=original===video?timers[timerIndex]:0;
  for(let i=delay;i>0;i--){
   if(token!==captureGeneration||source!==original)throw captureCancelled();
   $('countdown').hidden=false;$('countdown').textContent=i;await wait(1000);
  }
  $('countdown').hidden=true;
  if(token!==captureGeneration||source!==original||!cameraPageVisible())throw captureCancelled();
  // The selected ratio is locked, but use the video dimensions at exposure time.
  config.videoSize=dimensions(original);
  capturingPhoto=true;stopPreviewLoop();if(typeof sleepAI==='function')sleepAI();
  const captured=original===video?await captureStillOrFrame(config,signal):await frameCapture(original,config,signal,'読み込み写真');
  if(token!==captureGeneration||!cameraPageVisible())throw captureCancelled();
  assertCapture(signal);
  const {blob,width,height,tag,reason,inputSize,attemptSize}=captured;
  clearResult();resultFile=new File([blob],'KumaPhoto-'+new Date().toISOString().replace(/[:.]/g,'-')+'.jpg',{type:'image/jpeg'});
  resultURL=URL.createObjectURL(blob);$('resultImage').src=resultURL;$('download').href=resultURL;$('download').download=resultFile.name;
  $('captureInfo').textContent=tag+(reason?'（'+reason+'）':'')+' ／ '+width+' × '+height+' px'+(inputSize?'（元 '+inputSize[0]+' × '+inputSize[1]+'）':attemptSize?'（API元 '+attemptSize[0]+' × '+attemptSize[1]+'）':'');
  $('result').showModal();status('書き出し完了：'+width+' × '+height);
 }catch(e){status(e.message||'撮影できませんでした。もう一度お試しください。')}
 finally{
  if(captureAbort===controller)captureAbort=null;
  capturingPhoto=false;$('countdown').hidden=true;busy=false;unlockCapture();resumeCamera();
  if(!$('result').open){redraw();if(typeof wakeAI==='function')wakeAI()}
 }
};
$('share').onclick=async()=>{if(!resultFile)return;try{if(navigator.canShare?.({files:[resultFile]})){await navigator.share({files:[resultFile]})}else{$('download').click();status('JPEGを保存して写真アプリへ取り込んでください。')}}catch(e){if(e.name!=='AbortError')status('共有できません。JPEG保存をお試しください。')}};$('closeResult').onclick=()=>$('result').close();$('result').addEventListener('close',()=>{clearResult();resumeCamera();redraw();if(typeof wakeAI==='function')wakeAI()});$('help').onclick=()=>$('helpDialog').showModal();$('closeHelp').onclick=()=>$('helpDialog').close();
window.addEventListener('pagehide',()=>{cancelCapture();suspendCamera();stopPreviewLoop()});
window.addEventListener('pageshow',()=>{resumeCamera();redraw()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelCapture();suspendCamera();stopPreviewLoop();if(typeof sleepAI==='function')sleepAI();if(typeof stopLevel==='function')stopLevel()}
 else if(cameraPageVisible()){resumeCamera();redraw();if(typeof wakeAI==='function')wakeAI();if(typeof startLevel==='function')startLevel()}
});
video.addEventListener('loadeddata',()=>{redraw()});video.addEventListener('playing',()=>{redraw()});
renderGuides();renderFilters();renderAdjust();setMode(null);if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
// Scene-first shooting experience. The original free camera and editor remain available.
const favoriteIds=new Set((()=>{const a=load('kuma-favorites',[]);return Array.isArray(a)?a:[]})());function toggleFavorite(id){if(favoriteIds.has(id))favoriteIds.delete(id);else favoriteIds.add(id);save('kuma-favorites',[...favoriteIds]);renderHome();updateLessonFav()}function updateLessonFav(){if(!chosenScene)return;$('lessonFav').textContent=favoriteIds.has(chosenScene.id)?'♥ 保存済み':'♡ 保存';$('lessonFav').setAttribute('aria-pressed',String(favoriteIds.has(chosenScene.id)))}
let chosenScene=null, activeScene=null, sceneVisible=true, lessonFromCamera=false, homeCat='すべて';
const sceneIndexes=new Map();
for(const sc of KumaScenes){g('撮影シーン',sc.name,sc.guides,sc.steps.map(a=>a[0]).join(' / '));sceneIndexes.set(sc.id,guides.length-1)}
const originalRefresh=refreshGuide;
refreshGuide=function(){const selected=guides[guideIndex];const scene=KumaScenes.find(sc=>sceneIndexes.get(sc.id)===guideIndex);if(scene){$('guide').innerHTML=sceneVisible?(typeof framedSceneGuide==='function'?framedSceneGuide(scene):scene.guides):'';$('guideLabel').hidden=true;$('tip').textContent=scene.steps.map(a=>a[0]).join(' / ')}else{originalRefresh()}if(activeScene&&selected!==guides[sceneIndexes.get(activeScene.id)]){$('sceneToggle').textContent='シーンガイドに戻す'}};
function showPage(page){for(const id of ['home','lesson','cameraPage'])$(id).hidden=id!==page;window.scrollTo(0,0);if(page==='cameraPage')layout()}
function renderHome(){const cats=['すべて','お気に入り','人物','おでかけ','カフェ','小物'];$('sceneCats').replaceChildren(...cats.map(cat=>button(cat,()=>{homeCat=cat;renderHome()},cat===homeCat)));const list=$('sceneGrid');list.replaceChildren();for(const sc of KumaScenes){if(homeCat==='お気に入り'?!favoriteIds.has(sc.id):homeCat!=='すべて'&&sc.cat!==homeCat)continue;const b=document.createElement('button');b.className='sceneCard';b.innerHTML=`<div class="sceneArt">${sc.make()}<span>${sc.lens}</span></div><div class="sceneCaption"><small>${sc.cat}</small><strong>${sc.name}</strong><span>${sc.sub}</span></div>`;b.onclick=()=>openLesson(sc);const card=document.createElement('div');card.className='scene-wrap';const fav=button(favoriteIds.has(sc.id)?'♥':'♡',()=>toggleFavorite(sc.id));fav.className='fav-button';fav.setAttribute('aria-label',sc.name+'のお気に入り');fav.setAttribute('aria-pressed',String(favoriteIds.has(sc.id)));card.append(b,fav);list.append(card)}if(!list.children.length){const p=document.createElement('p');p.className='empty-favs';p.textContent='♡ を押して、よく使う撮り方を保存しましょう。';list.append(p)}}
function openLesson(sc,fromCamera=false){chosenScene=sc;lessonFromCamera=fromCamera;updateLessonFav();$('lessonContent').innerHTML=`<div class="lesson-title"><span class="eyebrow">${sc.cat} / ${sc.lens}</span><h1>${sc.name}</h1><p>${sc.sub}</p></div><div class="lesson-example"><div class="example-tag">撮影イメージ</div>${sc.make()}</div><h2>スマホの構え方</h2><div class="setup"><div><small>レンズの目安</small><strong>${sc.lens}</strong></div><div><small>スマホの高さ</small><strong>${sc.height}</strong></div><div><small>角度</small><strong>${sc.angle}</strong></div></div><div class="voice-tip"><small>相手への声かけ</small><strong>${sc.voice || sc.steps[0][1]}</strong></div><h2>撮るときの3つのポイント</h2><div class="steps">${sc.steps.map(([a,b],i)=>`<div><span>${i+1}</span><section><strong>${a}</strong><p>${b}</p></section></div>`).join('')}</div><div class="personal-example"><h2>自分のお手本写真</h2><p>好きな写真をこのシーンに登録し、撮影時に重ねられます（端末内のみ）。</p><img id="personalImage" hidden alt="登録したお手本"><div class="personal-actions"><button id="personalPick" class="quiet">写真を登録</button><button id="personalDelete" class="quiet">解除</button></div><input type="file" accept="image/*" id="personalInput" hidden></div><p class="homefoot">見本は図解です。レンズ切替は端末によって制限があります。位置と角度は目安なので被写体に合わせて調整してください。</p>`;$('lessonShoot').textContent=fromCamera?'撮影に戻る →':'このガイドで撮影する →';showPage('lesson')}
function selectScene(sc){if(busy)return;activeScene=sc;sceneVisible=true;drawing=false;firstPoint=null;view.classList.remove('drawing');$('customGuide').textContent='自作ガイド（線を追加）';$('sceneInstruction').hidden=!sc;if(sc){guideIndex=sceneIndexes.get(sc.id);category='基本';$('sceneName').textContent=sc.name;$('sceneQuick').textContent=sc.steps[0][0]+' / '+sc.steps[1][0];$('sceneAngle').textContent=sc.lens+' ・ '+sc.height+' ・ '+sc.angle;$('sceneToggle').textContent='ガイド ON';$('ratio').disabled=false}else{guideIndex=0;category='基本';$('ratio').disabled=false}renderGuides();refreshGuide()}
$('freeCamera').onclick=()=>{selectScene(null);showPage('cameraPage');startCamera()};
$('lessonBack').onclick=()=>showPage(lessonFromCamera?'cameraPage':'home');
$('lessonShoot').onclick=()=>{if(lessonFromCamera){showPage('cameraPage');return}selectScene(chosenScene);showPage('cameraPage');startCamera()};
$('cameraBack').onclick=()=>{if(busy)return;++starting;++importTicket;importPending=false;cameraIntentOff();stopCamera();clearResult();setMode(null);ctx.clearRect(0,0,preview.width,preview.height);showPage('home')};
$('sceneReview').onclick=()=>{if(activeScene&&!busy)openLesson(activeScene,true)};
$('sceneToggle').onclick=()=>{if(!activeScene)return;const idx=sceneIndexes.get(activeScene.id);if(guideIndex!==idx){guideIndex=idx;category='基本';sceneVisible=true;renderGuides()}else sceneVisible=!sceneVisible;$('sceneToggle').textContent=sceneVisible?'ガイド ON':'ガイド OFF';refreshGuide()};
$('lessonFav').onclick=()=>{if(chosenScene)toggleFavorite(chosenScene.id)};renderHome();showPage('home');
