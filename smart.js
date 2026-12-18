'use strict';
// All photos, sensor readings and model inference stay in the browser. No remote runtime.
const sceneTargets=Object.create(null);
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(p.visibility??1)>.45&&(p.presence??1)>.4;
function poseMetrics(p,target){
 const points=ids=>ids.map(i=>p[i]).filter(validPoint),face=points([0,1,2,3,4,5,6,7,8]),eyes=points([2,5]),shoulders=points([11,12]),hips=points([23,24]),feet=points([27,28,29,30,31,32]);
 if(!face.length&&!shoulders.length)return null;
 const shoulderMid=shoulders.length?{x:mean(shoulders.map(q=>q.x)),y:mean(shoulders.map(q=>q.y))}:null;
 const shoulderWidth=shoulders.length===2?Math.hypot(shoulders[0].x-shoulders[1].x,(shoulders[0].y-shoulders[1].y)/target.aspect):null;
 const torso=hips.length&&shoulderMid?Math.abs(mean(hips.map(q=>q.y))-shoulderMid.y):null;
 // Shoulder size and torso height give a scale-dependent head estimate, also usable in back/side views.
 const headOffset=Math.max(.012,Math.min(.13,shoulderWidth?shoulderWidth*target.aspect*.32:torso?torso*.16:.038*target.sy));
 const head=face.length?Math.min(...face.map(q=>q.y))-headOffset:
  target.allowBack&&shoulderMid&&(shoulderWidth||torso)?shoulderMid.y-Math.max(.025,Math.min(.28,shoulderWidth?shoulderWidth*target.aspect*.88:torso*.68)):null;
 const center=target.upper?(shoulders.length?shoulders:face):(hips.length?hips:shoulders.length?shoulders:face);
 const cx=mean(center.map(q=>q.x)),foot=feet.length?Math.max(...feet.map(q=>q.y)):null;
 const bounds=points(target.upper?[0,2,5,7,8,11,12,13,14]:[0,2,5,7,8,11,12,13,14,23,24,25,26,27,28,29,30,31,32]);
 const eyeY=eyes.length?mean(eyes.map(q=>q.y)):face.length?mean(face.map(q=>q.y)):null;
 return {cx,head,foot,eyeY,shoulderWidth,faceCount:face.length,feetCount:feet.length,
  minX:Math.min(...bounds.map(q=>q.x)),maxX:Math.max(...bounds.map(q=>q.x)),confidence:face.length+shoulders.length+hips.length+feet.length};
}
function poseAdvice(poses,target){
 if(!target||!target.people?.length)return ['構図ガイドを目安に撮影してね',false];
 const expected=target.people, count=expected.length, sx=target.sx??1,sy=target.sy??1;
 let people=poses.map(p=>poseMetrics(p,target)).filter(Boolean);
 if(people.length<count)return [count===2?'2人とも画面に入れて、少し静止してみて':'人物を画面に入れて、少し静止してみて',false];
 if(count===1&&people.length>1){
  const t=expected[0];people.sort((a,b)=>{
   const score=p=>Math.abs(p.cx-t.x)*1.5+(p.head===null?.8:Math.abs(p.head-t.top))+(t.bottom!==null?(p.foot===null?.7:Math.abs(p.foot-t.bottom)):(p.shoulderWidth===null?.4:Math.abs(p.shoulderWidth-t.shoulderWidth)))-p.confidence*.002;
   return score(a)-score(b);
  });people=people.slice(0,1);
 }
 people=people.slice(0,count).sort((a,b)=>a.cx-b.cx);
 if(people.some(p=>p.head===null))return [target.allowBack?'頭と肩が画面に入るように、少し静止してみて':'顔と肩を画面に入れて、少し静止してみて',false];
 if(!target.upper&&people.some(p=>p.foot===null))return ['足元まで映るよう、少し離れてみて',false];
 if(people.some(p=>p.head<.015||(!target.upper&&p.foot>.985)))return [target.upper?'少し離れて、頭上の余白を作って':'少し離れて、頭と足元の余白を作って',false];
 if(people.some(p=>p.minX<.015||p.maxX>.985))return ['画面の端から少し離して、身体を収めて',false];
 const center=mean(people.map(p=>p.cx)),cx=mean(expected.map(p=>p.x));
 if(count===2){
  const gap=people[1].cx-people[0].cx,desired=expected[1].x-expected[0].x,tol=Math.max(.035,.09*sx);
  if(gap>desired+tol)return ['2人の間隔を少し狭めて、中央寄りに並んでみて',false];
  if(gap<desired-tol)return ['2人が重ならないように、少し間隔を空けて',false];
 }
 const xTolerance=Math.max(.035,.075*sx), yTolerance=Math.max(.035,.085*sy);
 if(target.upper){
  const p=people[0],t=expected[0];
  if(p.shoulderWidth===null)return ['両肩が見えるように、少し静止してみて',false];
  if(p.shoulderWidth<t.shoulderWidth*.66)return ['もう少し近づいて、上半身をガイドの大きさへ',false];
  if(p.shoulderWidth>t.shoulderWidth*1.43)return ['少し離れて、顔と肩を画面に収めて',false];
  if(p.eyeY===null)return ['目線が分かる角度で、少し静止してみて',false];
  if(center<cx-xTolerance)return ['カメラを少し左へ、人物を目印に合わせて',false];
  if(center>cx+xTolerance)return ['カメラを少し右へ、人物を目印に合わせて',false];
  if(p.eyeY<t.eyes-yTolerance)return ['カメラを少し上へ向け、目線をラインに合わせて',false];
  if(p.eyeY>t.eyes+yTolerance)return ['カメラを少し下へ向け、目線をラインに合わせて',false];
 }else{
  const tallest=Math.max(...people.map(p=>p.foot-p.head)),desiredHeight=Math.max(...expected.map(t=>t.bottom-t.top));
  if(tallest>desiredHeight+Math.max(.05,.12*sy))return ['少し後ろに下がって、全身を目印へ',false];
  if(tallest<desiredHeight-Math.max(.035,.12*sy))return ['少し近づいて、人物をガイドの大きさへ',false];
  if(center<cx-xTolerance)return ['カメラを少し左へ、人物を目印に合わせて',false];
  if(center>cx+xTolerance)return ['カメラを少し右へ、人物を目印に合わせて',false];
  const head=Math.min(...people.map(p=>p.head)),top=Math.min(...expected.map(t=>t.top)),foot=Math.max(...people.map(p=>p.foot)),bottom=Math.max(...expected.map(t=>t.bottom));
  if(head<top-yTolerance)return ['カメラを少し上へ向け、頭上の余白を作って',false];
  if(head>top+yTolerance)return ['カメラを少し下へ向け、頭を目印へ',false];
  if(foot>bottom+yTolerance)return ['足先が下の目印に収まるように調整して',false];
  if(foot<bottom-yTolerance)return ['足先をもう少し画面下の目印へ',false];
 }
 return [target.allowBack?'いい位置！ 背景と余白を確認して撮ろう':'いい位置！ 表情を確認してシャッターを押そう',true];
}
let aiOn=false,aiLoading=false,detector=null,aiGeneration=0,aiTimer=null,aiLast='',aiCandidate='',aiVotes=0,aiScene='',aiVideoTime=-1,aiLatency=0;
const aiCanvas=document.createElement('canvas');aiCanvas.width=240;aiCanvas.height=320;const aiContext=aiCanvas.getContext('2d');
function aiMessage(text,good=false){const e=$('aiMessage');e.hidden=false;if(e.textContent!==text)e.textContent=text;e.classList.toggle('good',good)}
function aiUI(){const b=$('aiToggle');b.textContent=aiLoading?'✦ AI 準備中（停止可）':aiOn?'✦ AIガイド ON':'✦ AIガイド OFF';b.setAttribute('aria-pressed',String(aiOn));if(!aiOn&&!aiLoading)$('aiMessage').hidden=true}
function sleepAI(){clearTimeout(aiTimer);aiTimer=null;aiLast='';aiCandidate='';aiVotes=0;aiVideoTime=-1}
function stopAI(){
 aiOn=false;aiLoading=false;++aiGeneration;sleepAI();aiScene='';aiLatency=0;
 if(detector){try{detector.close()}catch{}detector=null}aiUI();
}
function aiAvailable(){return aiOn&&detector&&cameraPageVisible()&&!busy&&!$('result').open&&source===video&&activeScene&&sceneTargets[activeScene.id]}
function aiCustom(){return guideIndex===guides.indexOf(custom)||drawing}
function wakeAI(){
 if(!aiAvailable()||aiTimer!==null)return;
 if(aiCustom()){aiMessage('自作ガイドを目安に撮影してね（シーンAIの位置判定は休止中）');return}
 if(!aiLast)aiMessage('人物の位置を確認中…');
 aiTimer=setTimeout(aiTick,80);
}
async function toggleAI(){
 if(busy)return;
 if(aiOn||aiLoading){stopAI();return}
 if(!activeScene||!sceneTargets[activeScene.id]){aiMessage('AIガイドは人物シーン専用です。料理・小物は輪郭ガイドを使ってください。');return}
 if(source!==video){aiMessage('カメラを起動してからAIガイドをONにしてください。');return}
 const id=++aiGeneration;aiLoading=true;aiUI();aiMessage('端末内AIを準備しています…');
 try{
  const path=new URL('./ai-assets/',location.href),{FilesetResolver,PoseLandmarker}=await import(new URL('vision_bundle.mjs',path).href);
  if(id!==aiGeneration)return;
  const files=await FilesetResolver.forVisionTasks(new URL('wasm/',path).href.replace(/\/$/,''));
  if(id!==aiGeneration)return;
  const d=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('pose_landmarker_lite.task',path).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
  if(id!==aiGeneration){d.close();return}
  detector=d;aiLoading=false;aiOn=true;aiUI();wakeAI();
 }catch(e){
  if(id!==aiGeneration)return;stopAI();aiMessage('AIを起動できません。モデルファイルが公開済みか、通信状況を確認してください。通常撮影は使えます。');console.warn('AI start',e);
 }
}
function aiTick(){
 aiTimer=null;if(!aiAvailable())return;
 if(aiCustom()){sleepAI();aiMessage('自作ガイドを目安に撮影してね（シーンAIの位置判定は休止中）');return}
 try{
  if(!zoomChanging&&video.readyState>=2&&video.currentTime!==aiVideoTime){
   const frameKey=activeScene.id+':'+aspect+':'+shownZoom;
   if(aiScene!==frameKey){aiScene=frameKey;aiLast='';aiCandidate='';aiVotes=0}
   aiVideoTime=video.currentTime;const c=crop(video,aspect);
   if(c){
    const aw=Math.max(1,Math.round(320*Math.min(1,aspect))),ah=Math.max(1,Math.round(320*Math.min(1,1/aspect)));
    if(aiCanvas.width!==aw)aiCanvas.width=aw;if(aiCanvas.height!==ah)aiCanvas.height=ah;
    aiContext.save();try{if(facing==='user'){aiContext.translate(aw,0);aiContext.scale(-1,1)}aiContext.drawImage(video,...c,0,0,aw,ah)}finally{aiContext.restore()}
    const start=performance.now(),poses=detector.detectForVideo(aiCanvas,start).landmarks||[];
    aiLatency=aiLatency*.7+(performance.now()-start)*.3;
    const [message,good]=poseAdvice(poses,framedTarget(sceneTargets[activeScene.id]));
    if(message===aiCandidate)aiVotes++;else{aiCandidate=message;aiVotes=1}
    // Require two agreeing frames for "good"; never keep a positive state after a new issue.
    if((aiVotes>=2)||(!good&&(!aiLast||aiLast.startsWith('いい位置')))){aiLast=message;aiMessage(message,good)}
    else if(good&&!aiLast)aiMessage('人物の位置を確認中…');
   }
  }
 }catch(e){stopAI();aiMessage('AI判定を停止しました。輪郭ガイドで撮影できます。');console.warn(e);return}
 if(aiAvailable())aiTimer=setTimeout(aiTick,Math.min(1600,Math.max(480,aiLatency*3)));
}
$('aiToggle').onclick=toggleAI;
// Level is always enabled during camera use; the only user action is OS permission.
let levelOn=false,levelPending=false,levelToken=0,levelTimeout=null,levelRoll=null,levelPermissionState='unknown',levelRequest=null;
function levelUI(){const el=$('levelPermission');el.hidden=levelPermissionState!=='denied'&&levelPermissionState!=='retry';}
function levelMessage(t){const el=$('levelMessage');el.hidden=false;if(el.textContent!==t)el.textContent=t}
function levelUnavailable(text){$('levelOverlay').hidden=true;levelMessage(text);levelUI()}
function foldedRoll(degrees){return ((degrees+90)%180+180)%180-90}
function levelReading(beta,gamma,screenAngle=0,overhead=false){
 const b=beta*Math.PI/180,g=gamma*Math.PI/180,a=screenAngle*Math.PI/180;
 // World up, expressed in the device coordinate system (Z-X'-Y'' Euler angles).
 const x=-Math.cos(b)*Math.sin(g),y=Math.sin(b),z=Math.cos(b)*Math.cos(g);
 const sx=x*Math.cos(a)-y*Math.sin(a),sy=x*Math.sin(a)+y*Math.cos(a);
 if(overhead){
  const tilt=Math.acos(Math.max(-1,Math.min(1,z)))*180/Math.PI;
  return {tilt,roll:Math.atan2(sx,Math.max(.01,z))*180/Math.PI,valid:true};
 }
 if(Math.hypot(sx,sy)<.34)return {valid:false};
 const roll=foldedRoll(Math.atan2(sx,sy)*180/Math.PI);
 return {tilt:Math.abs(roll),roll,valid:true};
}
function orientation(e){
 if(!levelOn||!cameraPageVisible()||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
 clearTimeout(levelTimeout);
 const overhead=activeScene?.id==='topCafe',screenAngle=screen.orientation?.angle??window.orientation??0,r=levelReading(e.beta,e.gamma,screenAngle,overhead);
 if(!r.valid){levelRoll=null;levelUnavailable('スマホを立てると左右の傾きが分かります。');return}
 const roll=r.roll,good=r.tilt<=3;
 levelRoll=levelRoll===null?roll:overhead?levelRoll*.6+roll*.4:foldedRoll(levelRoll+foldedRoll(roll-levelRoll)*.4);
 $('levelOverlay').hidden=source!==video;$('levelLine').style.transform=`rotate(${Math.max(-35,Math.min(35,levelRoll))}deg)`;
 const label=Math.round(r.tilt)+'°';if($('levelValue').textContent!==label)$('levelValue').textContent=label;$('levelOverlay').classList.toggle('good',good);
 levelMessage(overhead?(good?'真上の角度に近いです':'スマホを机と平行に近づけて'):(good?'左右の傾きはほぼ水平です':'スマホを左右に傾け、線を水平へ'));
}
function stopLevel(){++levelToken;levelOn=false;levelPending=false;levelRoll=null;clearTimeout(levelTimeout);window.removeEventListener('deviceorientation',orientation);$('levelOverlay').hidden=true;levelUI()}
async function startLevel(retry=false){if(levelOn||levelPending||!cameraPageVisible())return;if(!window.DeviceOrientationEvent){levelPermissionState='unsupported';levelUnavailable('この端末では傾きセンサーを利用できません。');return}if(!retry&&['denied','retry'].includes(levelPermissionState)){levelUnavailable('水平器には傾きセンサーの許可が必要です。詳細設定から許可できます。');return}const token=++levelToken;levelPending=true;levelMessage('傾きセンサーを準備しています…');try{if(typeof DeviceOrientationEvent.requestPermission==='function'&&levelPermissionState!=='granted'){if(!levelRequest){levelRequest=Promise.resolve(DeviceOrientationEvent.requestPermission()).then(result=>{levelPermissionState=result==='granted'?'granted':'denied';return result},e=>{levelPermissionState='retry';throw e}).finally(()=>{levelRequest=null;levelUI()})}if(await levelRequest!=='granted')throw Error('permission')}else levelPermissionState='granted';if(token!==levelToken||!cameraPageVisible())return;levelPending=false;levelOn=true;levelUI();levelMessage('傾きセンサーを待っています…');window.addEventListener('deviceorientation',orientation);levelTimeout=setTimeout(()=>{if(levelOn){stopLevel();levelPermissionState='retry';levelUnavailable('傾きデータを取得できません。詳細設定から再試行できます。')}},3500)}catch(e){if(token!==levelToken)return;stopLevel();if(levelPermissionState!=='denied')levelPermissionState='retry';levelUnavailable('水平器には傾きセンサーの許可が必要です。詳細設定から許可できます。')}}
$('levelPermission').onclick=()=>startLevel(true);
// IndexedDB storage for privately registered example photographs, scoped to this app.
let personalDbPromise=null,personalURL=null,personalTicket=0,sceneRefTicket=0;
function personalDb(){
 if(!personalDbPromise){
  personalDbPromise=new Promise((resolve,reject)=>{
   const r=indexedDB.open('kuma-photo-examples',1);
   r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('photos'))r.result.createObjectStore('photos')};
   r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();personalDbPromise=null};resolve(db)};
   r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('保存データにアクセスできません')) ;
  }).catch(e=>{personalDbPromise=null;throw e})
 }
 return personalDbPromise;
}
async function personalStore(action,id,value){const db=await personalDb();return new Promise((resolve,reject)=>{const tx=db.transaction('photos',action==='get'?'readonly':'readwrite'),store=tx.objectStore('photos'),r=action==='get'?store.get(id):action==='put'?store.put(value,id):store.delete(id);tx.oncomplete=()=>resolve(r.result);tx.onabort=tx.onerror=()=>reject(tx.error||r.error)})}
async function personalDisplay(sc){const ticket=++personalTicket;if(personalURL){URL.revokeObjectURL(personalURL);personalURL=null}const im=$('personalImage');if(!im)return;try{const blob=await personalStore('get',sc.id);if(ticket!==personalTicket||im!==$('personalImage'))return;im.hidden=!blob;$('personalDelete').disabled=!blob;if(blob){personalURL=URL.createObjectURL(blob);im.src=personalURL}else im.removeAttribute('src')}catch(e){if(ticket===personalTicket)im.hidden=true}}
function bindPersonal(sc){const input=$('personalInput');if(!input)return;$('personalPick').onclick=()=>input.click();input.onchange=async()=>{const f=input.files[0];input.value='';if(!f)return;try{const image=await readImage(f),c=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(image.naturalWidth,image.naturalHeight));c.width=Math.round(image.naturalWidth*scale);c.height=Math.round(image.naturalHeight*scale);c.getContext('2d').drawImage(image,0,0,c.width,c.height);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));if(!blob)throw Error('encode');await personalStore('put',sc.id,blob);if(chosenScene===sc&&input===$('personalInput'))personalDisplay(sc)}catch(e){alert('お手本写真を保存できませんでした。JPEG画像などをお試しください。')}};$('personalDelete').onclick=async()=>{try{await personalStore('delete',sc.id);if(chosenScene===sc)personalDisplay(sc)}catch{alert('解除できませんでした。')}};personalDisplay(sc)}
const prevLesson=openLesson;openLesson=function(sc,fromCamera=false){prevLesson(sc,fromCamera);bindPersonal(sc)};
const prevSelect=selectScene;selectScene=function(sc){stopAI();stopLevel();++sceneRefTicket;$('removeRef').click();prevSelect(sc);$('sceneExample').hidden=!sc; $('sceneExample').textContent='お手本を重ねる';};
const sceneExample=document.createElement('button');sceneExample.id='sceneExample';sceneExample.className='plain';sceneExample.textContent='お手本を重ねる';$('sceneInstruction').append(sceneExample);
sceneExample.onclick=async()=>{
 if(!activeScene||busy)return;
 if(!$('reference').hidden||pendingReferenceURL){$('removeRef').click();return}
 const sc=activeScene,ticket=++sceneRefTicket;
 try{const blob=await personalStore('get',sc.id);if(ticket!==sceneRefTicket||sc!==activeScene||$('cameraPage').hidden)return;
  if(!blob){status('撮り方を確認 → 自分のお手本写真 で登録できます。');return}displayReference(blob);
 }catch{status('お手本を読み込めません。')}
};
const prevBack=$('cameraBack').onclick;$('cameraBack').onclick=()=>{if(busy)return;stopAI();stopLevel();++sceneRefTicket;prevBack()};window.addEventListener('pagehide',()=>{sleepAI();stopLevel();++sceneRefTicket});
