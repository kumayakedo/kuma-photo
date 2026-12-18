'use strict';
// Outline, position markers and AI all derive from the same scene anchors.
let guideMode='both';
const guideButtons=[...document.querySelectorAll('[data-guide-mode]')];
const anchors={
 full:{people:[[50,21,.76]]},sit:{seated:true,people:[{x:50,top:10,bottom:96,eyes:21,shoulder:20,feetX:35}]},
 wide:{people:[[38,52,.46],[62,50,.48]]},park:{people:[[55,39,.56]]},upper:{people:[[50,9,1.48]],upper:true},
 back:{people:[[40,27,.69]],back:true},wideSolo:{people:[[50,49,.48]]},gate:{people:[[50,40,.54]]},
 streetSide:{people:[[30,24,.72]],side:true},couple:{people:[[36,22,.73],[64,21,.74]]}
};
const voices={full:'「片足をちょっと前に出してみて」',sit:'「足を斜め前に伸ばしてみて」',wide:'「もう少し近くに並んでみて」',park:'「そのまま自然に笑ってみて」',upper:'「ドリンクを胸のあたりで持ってみて」',back:'「ゆっくり歩いてみて」',wideSolo:'「その位置でこっちを向いてみて」',gate:'「真ん中に立ってみて」',streetSide:'「右の方を見てみて」',couple:'「肩を少し寄せてみて」',drink:'「片方のカップを少し持ち上げてみて」'};
function anchorFor(sc){
 const a=anchors[sc.id];if(!a)return null;
 const people=a.people.map(p=>{
  if(!Array.isArray(p))return p;
  const [x,y,s]=p;return {x,top:y-3*s,bottom:a.upper?null:y+94*s,eyes:y+(a.back?19:7)*s,eyeX:x+(a.side?4*s:0),shoulder:(a.side?16:24)*s,feetX:x};
 });
 return {...a,people,top:Math.min(...people.map(p=>p.top)),bottom:a.upper?null:Math.max(...people.map(p=>p.bottom)),cx:mean(people.map(p=>p.x))};
}
function framePoint(x,y){const [sx,sy]=frameScale();return [50+(x-50)*sx,50+(y-50)*sy]}
function markLabel(x,y,label){
 const w=Math.max(14,label.length*3.1+4);x=Math.max(w/2+1,Math.min(99-w/2,x));y=Math.max(4,Math.min(96,y));
 return `<g><rect x="${x-w/2}" y="${y-3}" width="${w}" height="6" rx="1.5" fill="#151813" fill-opacity=".9"/><text x="${x}" y="${y+1.1}" text-anchor="middle" font-size="3.3" font-family="system-ui,sans-serif" fill="#fff">${label}</text></g>`;
}
function personMarks(sc){
 const a=anchorFor(sc);if(!a)return '';
 const [sx]=frameScale(),[cx,top]=framePoint(a.cx,a.top),wide=Math.max(8,24*sx);
 let lines='',labels='';const positions=[];
 for(const p of a.people){
  const [x,y]=framePoint(p.eyeX??p.x,p.eyes);positions.push([x,y]);
  const w=Math.min(wide,Math.max(6,p.shoulder*sx));
  lines+=`<path d="M${x-w/2} ${y} H${x+w/2}"/><circle cx="${x}" cy="${y}" r="1.1"/>`;
  if(p.bottom!==null){const [fx,fy]=framePoint(p.feetX??p.x,p.bottom);const fw=a.seated?Math.max(10,38*sx):w;
   lines+=`<path d="M${Math.max(2,fx-fw/2)} ${fy} H${Math.min(98,fx+fw/2)}"/>`}
 }
 const left=Math.max(3,Math.min(...positions.map(p=>p[0]))-wide/2),right=Math.min(97,Math.max(...positions.map(p=>p[0]))+wide/2);
 lines+=`<path d="M${left} ${top} H${right}" stroke-dasharray="1.5 1.5"/>`;
 // One head/eye/feet label for two subjects avoids overlapping text.
 const eye=positions[positions.length-1],eyeLabelX=Math.min(88,eye[0]+wide*.5+10);
 labels+=markLabel(eyeLabelX,eye[1],a.back?'肩':'目線');
 labels+=markLabel(top<8?Math.max(14,left-8):cx,top<8?top+5:top-4,'頭上の余白');
 if(a.bottom!==null){const [fx,foot]=framePoint(a.seated?35:a.cx,a.bottom);labels+=markLabel(fx,Math.min(96,foot+4),'足先')}
 if(a.back||a.side){const [x,y]=framePoint(76,45);labels+=markLabel(x,y,a.back?'進む先の余白':'視線の先の余白')}
 return `<g stroke="#fff0ae" stroke-width=".7" fill="none" stroke-linecap="round">${lines}</g>${labels}`;
}
for(const sc of KumaScenes){
 sc.voice=voices[sc.id]||sc.steps[0][1];const a=anchorFor(sc);if(!a)continue;
 sceneTargets[sc.id]={upper:!!a.upper,allowBack:!!(a.back||a.side),people:a.people.map(p=>({x:p.x/100,top:p.top/100,bottom:p.bottom===null?null:p.bottom/100,eyes:p.eyes/100,shoulderWidth:p.shoulder/100}))};
}
framedSceneGuide=function(sc){
 if(guideMode==='off')return '';
 const [sx,sy]=frameScale(),transform=art=>`<g transform="translate(50 50) scale(${sx} ${sy}) translate(-50 -50)">${art}</g>`;
 let art='';if(guideMode==='outline'||guideMode==='both')art+=transform(sc.outlineArt);
 if(guideMode==='marks'||guideMode==='both')art+=anchors[sc.id]?personMarks(sc):transform(sc.markArt);return art;
};
function updateGuideMode(){
 const scene=activeScene&&guideIndex===sceneIndexes.get(activeScene.id);$('guideModes').hidden=!activeScene;
 guideButtons.forEach(b=>{const on=scene&&b.dataset.guideMode===guideMode;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
 $('showCustom').textContent=guideIndex===guides.indexOf(custom)?'自作ガイドを非表示':'自作ガイドを表示';
}
const refreshWithScene=refreshGuide;refreshGuide=function(){refreshWithScene();updateGuideMode();overlayStyle()};
function changeGuideAI(){sleepAI();wakeAI()}
function chooseMode(mode){
 if(!activeScene||busy)return;guideMode=mode;sceneVisible=mode!=='off';guideIndex=sceneIndexes.get(activeScene.id);drawing=false;firstPoint=null;view.classList.remove('drawing');$('customGuide').textContent='自作ガイド（線を追加）';refreshGuide();changeGuideAI();
}
for(const b of guideButtons)b.onclick=()=>chooseMode(b.dataset.guideMode);
const selectWithSensors=selectScene;selectScene=function(sc){
 if(busy)return;guideMode='both';selectWithSensors(sc);if(sc)$('sceneQuick').textContent=sc.steps[0][0]+' / '+sc.steps[1][0];$('voiceCamera').textContent=sc?'声かけ：'+sc.voice:'';updateGuideMode();
};
const voiceCamera=document.createElement('small');voiceCamera.id='voiceCamera';$('sceneAngle').after(voiceCamera);
$('showCustom').onclick=()=>{
 if(busy)return;
 if(guideIndex===guides.indexOf(custom)){
  if(activeScene)chooseMode(guideMode);
  else{guideIndex=0;drawing=false;firstPoint=null;view.classList.remove('drawing');$('customGuide').textContent='自作ガイド（線を追加）';refreshGuide()}
 }else{guideIndex=guides.indexOf(custom);drawing=false;firstPoint=null;view.classList.remove('drawing');$('customGuide').textContent='自作ガイド（線を追加）';refreshGuide()}
 changeGuideAI();
};
const guideDrawHandler=$('customGuide').onclick;$('customGuide').onclick=()=>{guideDrawHandler();changeGuideAI()};
updateGuideMode();
