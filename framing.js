'use strict';
// The same centered crop, aspect and residual digital zoom are used for preview, export and AI.
let digitalZoom=1,shownZoom=1,zoomTrack=null,zoomCaps=null,zoomBase=1,nativeRatio=1,zoomMin=1,zoomChanging=false,queuedZoom=null,zoomEpoch=0,zoomFailed=false,lowQuality=false;
const zoomRange=$('zoomRange'),zoomNote=$('zoomNote'),lensSelect=$('lensSelect');
function frameScale(){return [Math.min(1,.75/aspect),Math.min(1,aspect/.75)]}
function framedSceneGuide(scene){const [sx,sy]=frameScale();return scene.frameGrid+`<g transform="translate(50 50) scale(${sx} ${sy}) translate(-50 -50)">${scene.frameArt}</g>`}
function framedTarget(t){
 const [sx,sy]=frameScale(),x=n=>.5+(n-.5)*sx,y=n=>.5+(n-.5)*sy;
 return {...t,sx,sy,aspect,people:t.people.map(p=>({...p,x:x(p.x),top:y(p.top),bottom:p.bottom===null?null:y(p.bottom),eyes:y(p.eyes),shoulderWidth:p.shoulderWidth*sx}))};
}
function ratioLabel(){return ratios[ratioIndex][0]+' ▾'}
function setRatio(i){
 if(busy||!Number.isInteger(i)||!ratios[i])return;
 ratioIndex=i;aspect=ratios[i][1]||(()=>{const [w,h]=dimensions(source);return w&&h?w/h:3/4})();
 $('ratio').textContent=ratioLabel();layout();renderRatioOptions();syncZoom();
}
function renderRatioOptions(){
 const host=$('ratioOptions');host.replaceChildren();ratios.forEach(([label,a,desc],i)=>{
  const b=button('',()=>{setRatio(i);$('ratioDialog').close()},i===ratioIndex),fig=document.createElement('span');fig.className='ratio-shape';
  const r=a||aspect;fig.style.width=(36*Math.min(r,1))+'px';fig.style.height=(36*Math.min(1,1/r))+'px';
  const strong=document.createElement('strong');strong.textContent=label;const sub=document.createElement('small');sub.textContent=desc;
  b.append(fig,strong,sub);b.setAttribute('aria-pressed',String(i===ratioIndex));host.append(b)
 });
}
$('ratio').onclick=()=>{if(!busy){renderRatioOptions();$('ratioDialog').showModal()}};$('closeRatio').onclick=()=>$('ratioDialog').close();$('ratio').disabled=false;
function zoomDetails(){
 if(!source){zoomNote.textContent='カメラ起動後に倍率を調整できます。';lowQuality=false;return}
 const c=crop(source,aspect,digitalZoom),[w,h]=c?outputSize(c):[0,0],isLow=!!(w&&h&&(Math.min(w,h)<720||w*h<850000));
 const lens=source!==video?'写真の切り抜き倍率。':zoomFailed?'倍率の変更に失敗しました。カメラを起動し直すと戻せます。':zoomCaps?'対応する範囲はカメラ制御、残りはデジタル拡大。':'カメラ制御倍率は非対応。1倍以上はデジタル拡大。';
 const size=w&&h?' ／ '+(source===video?'映像基準の保存目安 ':'保存目安 ')+w+'×'+h+' px':'';
 zoomNote.textContent=lens+size+(isLow?' ／ 画質低下に注意':'');
 if(isLow&&!lowQuality&&source===video&&shownZoom>1&&!cameraPending)status('拡大すると画質が落ちます。倍率を下げるときれいに撮れます。');
 lowQuality=isLow;
}
function syncZoom(){
 zoomRange.min=String(zoomMin);zoomRange.value=String(Math.max(zoomMin,shownZoom));$('zoomValue').textContent=shownZoom.toFixed(1)+'×';zoomRange.disabled=!source||busy;
 for(const b of document.querySelectorAll('[data-zoom]')){
  const z=Number(b.dataset.zoom);b.disabled=!source||busy||z<zoomMin-.001;b.classList.toggle('selected',Math.abs(shownZoom-z)<.055);b.setAttribute('aria-pressed',String(Math.abs(shownZoom-z)<.055));
 }
 zoomDetails();$('zoomValue').classList.toggle('quality-low',!!(source&&lowQuality));
}
function resetZoom(){
 ++zoomEpoch;zoomTrack=null;zoomCaps=null;zoomBase=1;nativeRatio=1;zoomMin=1;digitalZoom=1;shownZoom=1;queuedZoom=null;zoomChanging=false;zoomFailed=false;lowQuality=false;lensSelect.hidden=true;
}
function supportedZoom(c,s){return !!(c&&Number.isFinite(c.min)&&Number.isFinite(c.max)&&c.min>0&&c.max>=c.min&&Number.isFinite(s)&&s>=c.min-.005&&s<=c.max+.005&&s>0&&c.max-c.min>.0001)}
async function setupLens(){
 const track=stream?.getVideoTracks()[0];if(!track)return;zoomTrack=track;
 try{const caps=track.getCapabilities?.().zoom,current=track.getSettings?.().zoom;
  if(supportedZoom(caps,current)){zoomCaps=caps;zoomBase=Number.isFinite(requestedBaseline)&&requestedBaseline>=caps.min&&requestedBaseline<=caps.max?requestedBaseline:current;nativeRatio=current/zoomBase;shownZoom=nativeRatio;zoomMin=Math.max(.5,Math.min(1,Math.ceil(caps.min/zoomBase*10-1e-6)/10))}
 }catch{}
 syncZoom();
 try{
  const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);if(track!==zoomTrack)return;
  lensSelect.replaceChildren();const current=track.getSettings?.().deviceId;const placeholder=document.createElement('option');placeholder.textContent='カメラを選択';placeholder.value='';lensSelect.append(placeholder);
  devices.forEach((d,i)=>{const opt=document.createElement('option');opt.value=d.deviceId;opt.textContent=d.label||`カメラ ${i+1}`;lensSelect.append(opt)});
  lensSelect.value=devices.some(d=>d.deviceId===current)?current:'';lensSelect.hidden=devices.length<2;
 }catch{}
}
function quantizedNative(desired,c,base){
 const raw=Math.max(c.min,Math.min(c.max,base*desired));
 if(!(c.step>0))return raw;
 // Do not go beyond the desired view when residual digital cropping can achieve it.
 const units=(raw-c.min)/c.step,stepped=c.min+(desired<1?Math.round(units):Math.floor(units+1e-6))*c.step;
 return Math.max(c.min,Math.min(c.max,Number(stepped.toFixed(6))));
}
async function controlNative(tr,value,epoch){
 let actual=tr.getSettings?.().zoom,tolerance=Math.max(.025,(zoomCaps?.step||0)/2+.005);
 if(Number.isFinite(actual)&&Math.abs(actual-value)<=tolerance)return actual;
 const prev=tr.getConstraints?.()||{},advanced=Array.isArray(prev.advanced)?prev.advanced.map(({zoom,...rest})=>rest).filter(x=>Object.keys(x).length):[];
 const base={...prev};delete base.zoom;delete base.advanced;
 try{await tr.applyConstraints({...base,...(advanced.length?{advanced}:{}),zoom:{exact:value}})}catch(e){if(epoch!==zoomEpoch)throw e}
 if(epoch!==zoomEpoch)throw Error('stale');
 actual=tr.getSettings?.().zoom;
 if(!Number.isFinite(actual)||Math.abs(actual-value)>tolerance){
  // Some browsers expose camera zoom through the advanced constraint set.
  await tr.applyConstraints({...base,advanced:[...advanced,{zoom:value}]});
  if(epoch!==zoomEpoch)throw Error('stale');
  actual=tr.getSettings?.().zoom;
 }
 if(!Number.isFinite(actual)||actual<=0||Math.abs(actual-value)>tolerance)throw Error('zoom not applied');
 return actual;
}
async function applyZoom(z){
 if(!source||busy||!Number.isFinite(z))return;
 queuedZoom=Math.max(zoomMin,Math.min(5,Math.round(z*10)/10));if(zoomChanging)return;
 zoomChanging=true;const epoch=zoomEpoch;
 try{
  while(queuedZoom!==null&&epoch===zoomEpoch){
   const desired=queuedZoom;queuedZoom=null;const tr=zoomTrack;
   if(tr&&zoomCaps&&source===video){
    try{const actual=await controlNative(tr,quantizedNative(desired,zoomCaps,zoomBase),epoch);if(epoch!==zoomEpoch)return;nativeRatio=actual/zoomBase}
    catch{
     if(epoch!==zoomEpoch)return;
     const actual=tr.getSettings?.().zoom;if(Number.isFinite(actual)&&actual>0)nativeRatio=actual/zoomBase;
     zoomFailed=true;zoomCaps=null;zoomMin=Math.min(5,Math.max(.5,Math.ceil(nativeRatio*10-1e-6)/10));
    }
   }
   // The displayed value is camera-controlled magnification times residual crop.
   digitalZoom=Math.max(1,desired/Math.max(.01,nativeRatio));
   // If an exposed camera step overshoots a sub-1x request, report the actual field of view.
   shownZoom=nativeRatio*digitalZoom;requestedZoom=shownZoom;
   syncZoom();redraw();
  }
 }finally{if(epoch===zoomEpoch){zoomChanging=false;if(typeof wakeAI==='function')wakeAI()}}
}
for(const b of document.querySelectorAll('[data-zoom]'))b.onclick=()=>applyZoom(Number(b.dataset.zoom));
zoomRange.oninput=()=>applyZoom(Number(zoomRange.value));lensSelect.onchange=()=>{if(lensSelect.value&&!busy)startCamera(lensSelect.value)};
const priorMode=setMode;setMode=function(s){resetZoom();priorMode(s);if(s===video)setupLens();syncZoom();layout()};
video.addEventListener('resize',()=>{if(source===video){layout();syncZoom()}});
let pinch=null;const distance=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
view.addEventListener('touchstart',e=>{if(source&&!busy&&!drawing&&e.touches.length===2){pinch={d:distance(e),z:shownZoom};e.preventDefault()}},{passive:false});
view.addEventListener('touchmove',e=>{if(pinch&&!busy&&e.touches.length===2){e.preventDefault();applyZoom(pinch.z*distance(e)/Math.max(1,pinch.d))}},{passive:false});
for(const event of ['touchend','touchcancel'])view.addEventListener(event,()=>{pinch=null});
const priorShutter=$('shutter').onclick;$('shutter').onclick=()=>{if(zoomChanging){status('倍率を調整中です。少ししてから撮影してください。');return}return priorShutter()};
setRatio(0);syncZoom();
// Apply a completed shell update automatically, but never reload during shooting or lesson editing.
let shellUpdatePending=false,lastUpdateCheck=0;
function applyPendingShell(){if(shellUpdatePending&&!$('home').hidden&&!document.hidden&&!busy){shellUpdatePending=false;location.reload()}}
function checkShellUpdate(){
 if(!('serviceWorker'in navigator)||document.hidden||Date.now()-lastUpdateCheck<120000)return;
 lastUpdateCheck=Date.now();navigator.serviceWorker.getRegistration('./').then(r=>r?.update()).catch(()=>{});
}
if('serviceWorker'in navigator){
 let hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController){shellUpdatePending=true;applyPendingShell()}hadController=true});
 navigator.serviceWorker.ready.then(()=>checkShellUpdate()).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkShellUpdate();applyPendingShell()}});
}
