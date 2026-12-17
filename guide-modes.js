'use strict';
// A single coordinate system for outline, position markers, and the existing AI targets.
let guideMode='both';
const guideButtons=[...document.querySelectorAll('[data-guide-mode]')];
// Coordinates are derived from the original silhouettes rather than generic grid positions.
const anchors={full:{people:[[50,21,.76]]},sit:{eyes:[[50,21]],head:10,feet:96,cx:50},wide:{people:[[38,52,.46],[62,50,.48]]},park:{people:[[55,39,.56]]},upper:{people:[[50,9,1.48]],upper:true},back:{people:[[40,27,.69]],back:true},wideSolo:{people:[[50,49,.48]]},gate:{people:[[50,40,.54]]},streetSide:{people:[[30,24,.72]]},couple:{people:[[36,22,.73],[64,21,.74]]}};
const voices={full:'「片足をちょっと前に出してみて」',sit:'「足を斜め前に伸ばしてみて」',wide:'「もう少し近くに並んでみて」',park:'「そのまま自然に笑ってみて」',upper:'「ドリンクを胸のあたりで持ってみて」',back:'「ゆっくり歩いてみて」',wideSolo:'「その位置でこっちを向いてみて」',gate:'「真ん中に立ってみて」',streetSide:'「右の方を見てみて」',couple:'「肩を少し寄せてみて」',drink:'「片方のカップを少し持ち上げてみて」'};
function anchorFor(sc){const a=anchors[sc.id];if(!a)return null;if(!a.people)return a;const ps=a.people;return {...a,eyes:ps.map(([x,y,s])=>[x,y+7*s]),head:Math.min(...ps.map(([x,y,s])=>y-3*s)),feet:a.upper?null:Math.max(...ps.map(([x,y,s])=>y+94*s)),cx:ps.reduce((t,p)=>t+p[0],0)/ps.length};}
function framePoint(x,y){const [sx,sy]=frameScale();return [50+(x-50)*sx,50+(y-50)*sy]}
function markLabel(x,y,label){const w=Math.max(14,label.length*3.1+4);x=Math.max(w/2+1,Math.min(99-w/2,x));y=Math.max(4,Math.min(96,y));return `<g><rect x="${x-w/2}" y="${y-3}" width="${w}" height="6" rx="1.5" fill="#151813" fill-opacity=".9"/><text x="${x}" y="${y+1.1}" text-anchor="middle" font-size="3.3" font-family="system-ui,sans-serif" fill="#fff">${label}</text></g>`}
function personMarks(sc){const a=anchorFor(sc);if(!a)return '';const [cx,top]=framePoint(a.cx,a.head),[,foot]=framePoint(a.cx,a.feet??100);const [sx]=frameScale();let lines='',labels='';const width=Math.max(8,24*sx);for(const [x,y] of a.eyes){const [X,Y]=framePoint(x,y+(a.back?11:0));lines+=`<path d="M${X-width*.5} ${Y} H${X+width*.5}"/><circle cx="${X}" cy="${Y}" r="1.1"/>`;labels+=markLabel(Math.min(88,X+width*.5+10),Y,a.back?'肩':'目線')}
 lines+=`<path d="M${Math.max(3,cx-width)} ${top} H${Math.min(97,cx+width)}" stroke-dasharray="1.5 1.5"/>`;labels+=markLabel(cx,top-4,'頭上の余白');if(a.feet!==null){lines+=`<path d="M${Math.max(3,cx-width)} ${foot} H${Math.min(97,cx+width)}"/>`;labels+=markLabel(cx,Math.min(96,foot+4),'足先')};if(['back','streetSide'].includes(sc.id)){const [x,y]=framePoint(76,45);labels+=markLabel(x,y,'視線の先の余白')}
 return `<g stroke="#fff0ae" stroke-width=".7" fill="none" stroke-linecap="round">${lines}</g>${labels}`;
}
for(const sc of KumaScenes){sc.voice=voices[sc.id]||sc.steps[0][1];const a=anchorFor(sc);if(a&&sceneTargets[sc.id])sceneTargets[sc.id]=[sceneTargets[sc.id][0],a.cx/100,a.head/100,a.feet===null?null:a.feet/100]}
framedSceneGuide=function(sc){if(guideMode==='off')return '';const [sx,sy]=frameScale();const transform=art=>`<g transform="translate(50 50) scale(${sx} ${sy}) translate(-50 -50)">${art}</g>`;let art='';if(guideMode==='outline'||guideMode==='both')art+=transform(sc.outlineArt);if(guideMode==='marks'||guideMode==='both')art+=anchors[sc.id]?personMarks(sc):transform(sc.markArt);return art};
function updateGuideMode(){const scene=activeScene&&guideIndex===sceneIndexes.get(activeScene.id);$('guideModes').hidden=!activeScene;guideButtons.forEach(b=>{const on=scene&&b.dataset.guideMode===guideMode;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});$('showCustom').textContent=guideIndex===guides.indexOf(custom)?'自作ガイドを非表示':'自作ガイドを表示'}
const refreshWithScene=refreshGuide;refreshGuide=function(){refreshWithScene();updateGuideMode()};
function chooseMode(mode){if(!activeScene)return;guideMode=mode;sceneVisible=mode!=='off';guideIndex=sceneIndexes.get(activeScene.id);drawing=false;firstPoint=null;view.classList.remove('drawing');$('customGuide').textContent='自作ガイド（線を追加）';refreshGuide()}
for(const b of guideButtons)b.onclick=()=>chooseMode(b.dataset.guideMode);
const selectWithSensors=selectScene;selectScene=function(sc){guideMode='both';selectWithSensors(sc);if(sc)$('sceneQuick').textContent=sc.steps[0][0]+' / '+sc.steps[1][0];$('voiceCamera').textContent=sc?'声かけ：'+sc.voice:'';updateGuideMode()};
const voiceCamera=document.createElement('small');voiceCamera.id='voiceCamera';$('sceneAngle').after(voiceCamera);
$('showCustom').onclick=()=>{if(guideIndex===guides.indexOf(custom)){if(activeScene)chooseMode(guideMode);else{guideIndex=0;drawing=false;firstPoint=null;view.classList.remove('drawing');$('customGuide').textContent='自作ガイド（線を追加）';refreshGuide()}}else{guideIndex=guides.indexOf(custom);drawing=false;firstPoint=null;view.classList.remove('drawing');$('customGuide').textContent='自作ガイド（線を追加）';refreshGuide()}};
$('filterQuick').onclick=()=>{$('advanced').open=true;document.querySelector('[data-tab="filters"]').click();$('filters').scrollIntoView({block:'nearest',behavior:'smooth'})};
// Do not give scene-specific AI instructions while a custom composition is selected.
const oldPoseAdvice=poseAdvice;poseAdvice=function(poses,target){if(activeScene&&guideIndex===guides.indexOf(custom))return ['自作ガイドを目安に撮影してね（シーンAIの位置判定は休止中）',false];return oldPoseAdvice(poses,target)};
updateGuideMode();
