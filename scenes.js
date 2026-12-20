'use strict';
// Original vector lesson illustrations. All coordinates are percentages of the portrait frame.
const KumaScenes=(()=>{
const p=(d,fill='none',extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
const el=(x,y,rx,ry,fill='none',extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const rect=(x,y,w,h,fill='none',extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${fill}" ${extra}/>`;
const line=(x,y,X,Y)=>p(`M${x} ${y} L${X} ${Y}`);
const group=(art,transform='')=>`<g transform="${transform}">${art}</g>`;
const grid=`<g stroke="#fff" stroke-opacity=".36" stroke-width=".35" fill="none">${[33.33,66.67].map(x=>line(x,0,x,100)+line(0,x,100,x)).join('')}</g>`;
const marker=(x,y,t,w=22)=>`<g stroke="none"><rect x="${Math.max(1,Math.min(99-w,x-w/2))}" y="${y-3}" width="${w}" height="5.8" rx="1.6" fill="#18201e" fill-opacity=".88"/><text x="${Math.max(1+w/2,Math.min(99-w/2,x))}" y="${y+.8}" text-anchor="middle" font-size="3" font-family="system-ui,sans-serif" fill="#fff">${t}</text></g>`;
const outline=(s)=>`<g fill="none" stroke="#ffefba" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1.6 1.1">${s}</g>`;
function standing(x=50,y=20,scale=.78,style='front'){
 let head=el(0,7,7.5,7.4),hair=p('M-8 8 Q-10 -3 0 -3 Q11 -3 9 12 L12 24 Q5 28 1 20 L-10 24 Z'),top=p('M-6 15 Q-12 16 -15 21 L-12 39 L-8 37 L-7 46 L8 46 L9 31 L12 39 L15 36 L14 22 Q10 16 6 15 Z'),skirt=p('M-8 43 L8 43 L16 63 Q0 67 -16 63 Z'),legs=p('M-10 64 L-2 64 L-3 85 L-5 92 L-12 92 L-12 87 Z M2 64 L10 64 L9 85 L13 91 L12 94 L3 94 L2 89 Z'),shoes=p('M-12 87 L-5 87 L-3 94 L-15 94 L-15 92 Z M3 88 L9 88 L14 92 L14 94 L2 94 Z');
 if(style==='back'){
  head=el(0,8,7.3,8);hair=p('M-9 8 Q-10 -3 0 -3 Q11 -3 9 9 L12 28 Q7 36 1 27 Q-5 35 -12 28 L-8 15 Z');
  top=p('M-7 15 Q-15 17 -16 25 L-12 39 L-6 35 L-7 46 L8 46 L9 34 L14 42 L17 37 L12 20 Q6 15 5 15 Z');
  legs=p('M-11 63 L-2 64 L-8 86 L-14 89 L-16 86 L-8 65 Z M1 63 L10 64 L8 81 L13 92 L6 94 L1 91 Z');
  shoes=p('M-16 86 L-9 86 L-7 91 L-18 93 Z M5 89 L12 89 L15 94 H5 Z');
 }else if(style==='side'){
  head=p('M-6 2 Q-1 -2 5 1 L7 6 L11 9 L7 11 L7 14 Q5 17 -1 16 L-6 12 Z');
  hair=p('M-7 9 Q-9 -3 1 -3 Q8 -2 7 6 L3 6 Q0 8 2 14 L-2 24 L-10 22 Z');
  top=p('M-4 15 Q-10 16 -11 22 L-9 40 L-4 39 L-5 46 L8 46 L8 32 L13 41 L17 38 L10 22 Q6 16 3 15 Z');
  skirt=p('M-5 43 H8 L14 63 Q2 67 -11 63 Z');
  legs=p('M-7 63 L0 64 L-2 83 L3 91 L-6 92 L-8 86 Z M3 64 L10 63 L10 84 L15 91 L14 94 L5 94 L4 89 Z');
  shoes=p('M-7 87 L-1 88 L5 94 H-9 Z M5 89 L12 89 L18 94 H5 Z');
 }else if(style==='relaxed'){
  top=p('M-6 15 Q-15 17 -14 22 L-13 38 L-7 37 L-7 46 H8 L8 33 L15 27 L14 21 L9 29 L7 17 Z');
  legs=p('M-10 63 L-2 64 L-4 86 L-7 92 L-13 92 L-13 87 Z M2 64 L10 64 L12 78 L16 90 L11 94 L4 91 Z');
  shoes=p('M-13 88 H-6 L-3 94 H-15 Z M5 88 L12 88 L18 94 H4 Z');
 }
 const shape=hair+head+top+skirt+legs+shoes;
 const coloredHead=head.replace('fill="none"','fill="#eac1ab"'),coloredHair=hair.replace('fill="none"','fill="#53413d"');const art=(style==='back'?coloredHead+coloredHair:coloredHair+coloredHead)+top.replace('fill="none"','fill="#f2e5d7"')+skirt.replace('fill="none"','fill="#ac827c"')+legs.replace('fill="none"','fill="#eac1ab"')+shoes.replace('fill="none"','fill="#594b49"')+p('M-7 48 L-10 62 M0 47 V64 M7 48 L11 62','none','stroke="#896863" stroke-width=".6"');
 return {shape:group(shape,`translate(${x} ${y}) scale(${scale})`),art:group(art,`translate(${x} ${y}) scale(${scale})`)};
}
function seated(){const parts=[['M42 23 Q38 10 50 10 Q62 10 59 25 L63 43 L40 43 Z','#594542'],['M46 21 Q43 15 50 14 Q58 15 57 21 Q56 29 51 29 Q46 28 46 21 Z','#eac1ab'],['M46 29 L39 34 L35 52 L43 57 L58 54 L62 39 L56 29 Z','#e8d5c6'],['M40 51 Q55 48 68 58 L79 72 Q65 78 50 71 L27 76 L24 69 Z','#a98682'],['M56 68 L65 69 L61 82 L51 94 L43 94 L45 90 L53 79 Z M37 69 L45 71 L37 85 L28 94 L20 94 L23 89 L31 79 Z','#eac1ab'],['M43 90 L52 91 L53 95 L39 96 Z M20 90 L29 91 L29 96 L16 96 Z','#61504b'],['M58 37 L64 45 L56 52 L52 48 L57 42 L52 28 L55 26 Z','#eac1ab']];return {shape:parts.map(a=>p(a[0])).join(''),art:parts.map(a=>p(...a)).join('')}}
function cup(x,y,w=17,h=25,kind='coffee'){const d=`M${x-w/2} ${y-h/2} L${x-w*.36} ${y+h/2} Q${x} ${y+h*.6} ${x+w*.36} ${y+h/2} L${x+w/2} ${y-h/2} Z`,rim=el(x,y-h/2,w/2,h*.12);return {shape:p(d)+rim,art:p(d,kind==='green'?'#889c70':'#95694c')+el(x,y-h/2,w/2,h*.12,'#f3e5cc')+el(x,y-h/2,w*.37,h*.075,kind==='green'?'#8a9e67':'#76513b')+p(`M${x-w*.28} ${y-h*.22} L${x-w*.21} ${y+h*.34}`,'none','stroke="#fff" stroke-opacity=".35" stroke-width="1"')}}
function cake(x,y,s=1){const shape=el(0,6,20,8)+p('M-12 -10 L10 -15 L15 5 L-12 8 Z')+el(0,-14,4,3);const art=el(0,6,20,8,'#f7eee5')+p('M-12 -10 L10 -15 L15 5 L-12 8 Z','#d4a68b')+p('M-12 -5 L12 -10 L13 -5 L-12 1 Z','#f4e8ce')+p('M-12 -10 L10 -15 L14 -10 L-10 -5 Z','#f5e4d9')+el(0,-14,4,3,'#b46a63');return {shape:group(shape,`translate(${x} ${y}) scale(${s})`),art:group(art,`translate(${x} ${y}) scale(${s})`)}}
function bear(x,y,s=1){const shape=el(-6,-11,5,5)+el(6,-11,5,5)+el(0,-5,10,9)+el(0,9,9,12)+el(-9,8,4,7)+el(9,8,4,7)+el(-5,21,5,4)+el(5,21,5,4);return {shape:group(shape,`translate(${x} ${y}) scale(${s})`),art:group(shape.replaceAll('fill="none"','fill="#b98a61"')+el(0,-2,5,4,'#e6c29f')+el(-3,-6,.8,.8,'#463c34')+el(3,-6,.8,.8,'#463c34')+el(0,-3,1.2,1,'#463c34'),`translate(${x} ${y}) scale(${s})`)}}
function combine(...parts){return {shape:parts.map(a=>a.shape).join(''),art:parts.map(a=>a.art).join('')}}
const bg={street:rect(-2,-2,104,104,'#d5c8b6')+rect(8,0,27,70,'#a6a598')+rect(12,4,19,63,'#bbbbae')+rect(67,0,25,64,'#a18a7c')+rect(71,4,17,55,'#88766f')+p('M0 72 L100 68 V100 H0Z','#b1a396')+p('M0 84 L100 78 M0 97 L100 89','none','stroke="#ded0c2" stroke-width=".6"'),stairs:rect(-2,-2,104,104,'#d9cbbb')+rect(33,0,41,44,'#97807c')+rect(38,4,31,38,'#af9189')+p('M0 46 H100 V100 H0Z','#b4aaa2')+p('M0 50 H100 M0 60 H100 M0 72 H100 M0 85 H100','none','stroke="#ded5ce" stroke-width="2"'),cafe:rect(-2,-2,104,104,'#a69b8a')+rect(6,2,39,33,'#c8d4ca')+p('M8 17 H43 M24 2 V34','none','stroke="#eee7d8" stroke-width="1.4"')+p('M0 40 L100 30 V100 H0Z','#c7a784')+p('M0 69 L70 48 L100 57 M0 91 L100 67','none','stroke="#b69778" stroke-width=".6"'),park:rect(-2,-2,104,104,'#c4d5cf')+p('M0 57 L23 47 L39 57 L76 49 L100 57 V100 H0Z','#a9af92')+p('M13 66 V30 H30 V23 L39 13 L48 23 V43 H58 V20 L68 8 L78 20 V66Z','#e5cebc')+rect(31,48,14,18,'#988b83')+rect(60,28,10,15,'#a49689')+p('M0 80 L100 75 V100 H0Z','#c4b2a3')};
const full=standing(50,21,.76,'relaxed'),wide=combine(standing(38,52,.46,'relaxed'),standing(62,50,.48)),sit=seated(),park=standing(55,39,.56),back=standing(40,27,.69,'back'),upper=standing(50,9,1.48),one=combine(cup(33,43,19,30),cup(68,73,22,24,'green')),tri=combine(cup(50,39,17,25,'green'),cake(27,68,.78),cake(74,72,.75)),diagonal=combine(cake(30,71,.95),cup(73,36,18,27)),plush=bear(50,58,1.18);
const list=[
 ['full','人物','全身をバランスよく','迷ったらまずこれ','street',full,'1×目安','おへそ〜腰の高さ','スマホを立てる',[['顔は上の横線より少し上','頭の上に余白を残す'],['靴は下の目印へ','足先を切らず、少し余白を残す'],['身体は中央へ','片足を軽く前に。建物の縦線も確認']],marker(50,16,'頭の余白')+marker(50,96,'足先の目安')+line(15,33,85,33)+line(15,93,85,93),'近づきすぎると頭や足元の余白がなくなりやすい'],
 ['sit','人物','座りポーズ','階段・ベンチで','stairs',sit,'1×目安','座った人の胸〜腰','足の方向に少し斜め',[['顔を中央の目印へ','手や小物を顔の近くに'],['足先は下へ流す','片足を斜め前に伸ばしてもらう'],['服と髪をチェック','撮る前に裾や髪の乱れを伝える']],marker(50,8,'顔の位置')+marker(37,97,'足先')+line(18,94,72,64),'足を引きすぎるとポーズが窮屈に見えやすい'],
 ['wide','人物','広角で2人を撮る','背景も一緒に残す','park',wide,'0.5×目安','腰〜おへその高さ','わずかに上向きも可',[['上半分は背景','2人を画面下半分へ'],['足元は下に合わせる','靴が切れないように'],['画面端は避ける','広角の歪みを抑えるため2人とも中央寄りに']],marker(50,25,'背景の余白')+marker(50,96,'足元')+line(10,50,90,50),'人物が画面の端に寄ると歪みやすい'],
 ['park','人物','テーマパーク・旅行','建物もコーデも','park',park,'1× / 0.5×','腰の高さ','柱と画面の縦線を揃える',[['建物を上側に入れる','シンボルが切れない位置へ'],['人物は中央より下','背景を広く見せる'],['足先を確認','近づきすぎず一歩ずつ調整']],marker(50,6,'建物を残す')+marker(55,96,'足元')+line(55,34,55,95),'背景を切りすぎると場所の雰囲気が伝わりにくい'],
 ['upper','人物','上半身・小物と一緒','ぬい・ドリンクを持って','street',upper,'1× / 2×','目線〜胸の高さ','スマホを立てる',[['目線は上のラインへ','顔を中央付近に合わせる'],['小物は胸の近く','顔を隠しすぎないように'],['肩を軽く斜めに','少し離れて撮ると自然']],marker(50,30,'目線')+line(12,33,88,33),'顔に近づきすぎると遠近感が強くなる'],
 ['back','人物','後ろ姿・街歩き','自然な雰囲気を残す','street',back,'1×目安','腰〜胸の高さ','進む方向に余白',[['人物を左寄りに','右側に風景や進む先を入れる'],['靴まで入れる','歩き始めに合わせて撮る'],['背景の線を整える','柱や建物が傾かないように']],marker(72,38,'進む先の余白')+marker(40,96,'足元'),'進む方向に余白がないと窮屈に見える'],
 ['drink','カフェ','ドリンク2つ','カップを縦線に合わせる','cafe',one,'1× / 2×','テーブルの少し上','斜め約45°から',[['カップを左右の縦線へ','奥と手前にずらして置く'],['片方を手で持ってもOK','自然な動きを入れる'],['机の角も少し入れる','奥行きが出やすい']],marker(33,20,'奥のカップ')+marker(68,91,'手前のカップ')+line(33,27,33,60)+line(68,55,68,87),'2つを横一列に並べると奥行きが弱くなる'],
 ['triangle','カフェ','スイーツ3点','三角に並べるだけ','cafe',tri,'1×目安','テーブルの上','斜め約45°から',[['奥にドリンク','上の目印にカップを置く'],['手前にスイーツ2つ','3点で三角形を作る'],['主役にピント','手前や背景が少しぼけても自然']],marker(50,20,'奥のドリンク')+marker(26,88,'ケーキ')+marker(74,89,'ケーキ')+p('M50 39 L27 68 L74 72 Z'),'3つを一直線に並べるより視線に流れを作りやすい'],
 ['diagonal','カフェ','ケーキと飲み物','斜めに置いて奥行き','cafe',diagonal,'1× / 2×','テーブルの少し上','斜め約45°から',[['手前左にケーキ','主役の皿を切りすぎない'],['奥右にドリンク','斜めの線に合わせる'],['背景を整理','袋やスマホなどを画面外へ']],marker(73,16,'ドリンク')+marker(30,91,'ケーキ')+line(15,85,85,24),'食べ物が重なりすぎると主役が分かりにくい'],
 ['plush','小物','ぬい撮り','ぬいも背景もかわいく','park',plush,'1× / 2×','ぬいの目線','水平に近く',[['ぬいの顔を中央へ','背景が見える余白を残す'],['ぬいの目線まで下げる','上から撮りすぎない'],['手や台を整理','背景と輪郭が重ならない位置へ']],marker(50,31,'顔をここへ')+marker(50,89,'足元'),'上から撮ると背景が地面ばかりになりやすい']
 ,['wideSolo','おでかけ','広角で全身＋景色','背景を大きく、足元は下へ','park',standing(50,49,.48),'0.5×目安','腰の高さ','わずかに上向き',[['上側は景色に','人物は下半分の中央付近'],['靴は下の目印へ','端に寄りすぎない'],['少し離れて調整','歪みが強ければ1×に戻す']],marker(50,25,'景色を残す')+marker(50,96,'足先')+line(12,48,88,48),'広角で遠くに立たせすぎると人物が小さくなる']
 ,['gate','おでかけ','お城・シンボル前','テーマパークの記念写真','park',standing(50,40,.54),'1× / 0.5×','腰の高さ','建物の垂直線を意識',[['建物の頂点を入れる','頭上の空間を確認'],['人物は下の中央へ','建物の真ん中と合わせる'],['靴を切らない','背景と人物のバランスを整える']],marker(50,6,'建物の頂点')+marker(50,96,'足先')+line(50,10,50,94),'建物の頭が切れると場所が伝わりにくい']
 ,['streetSide','おでかけ','街並み・横向き','視線の先に余白を作る','street',standing(30,24,.72,'side'),'1×目安','おへそ〜腰','スマホを立てる',[['左側に立ってもらう','顔を右へ向けてもらう'],['右側は街並みを残す','視線の先に余白を作る'],['靴を下の線へ','片足を軽く前に']],marker(30,15,'頭の余白')+marker(70,44,'視線の先')+marker(30,96,'足先'),'視線の先が狭いと窮屈に見える']
 ,['couple','人物','2人の全身','並んで自然に撮る','street',combine(standing(36,22,.73),standing(64,21,.74,'relaxed')),'1×目安','腰の高さ','スマホを立てる',[['2人を中央寄りに','肩が近づくように'],['靴は下の目印へ','身長差はそのままでOK'],['頭上に余白を','少し離れて全身を入れる']],marker(50,15,'頭の余白')+marker(50,96,'足先'),'近すぎると2人の足や頭が切れやすい']
 ,['singleDrink','カフェ','カップ1つ・余白','机の角と光を活かす','cafe',cup(67,69,22,34),'1× / 2×','テーブルの少し上','斜め約45°から',[['右下にカップ','縦の線に合わせる'],['机の角を入れる','背景を広めに残す'],['カップにピント','窓の光を横から入れる']],marker(67,91,'カップ')+line(67,38,67,86),'カップを画面いっぱいにすると余白がなくなる']
 ,['topCafe','カフェ','真上からスイーツ','平行に整えて撮る','cafe',combine(cake(30,35,.9),cake(70,65,.9)),'1×目安','テーブルの真上','スマホを地面と平行に',[['皿を対角に配置','小物も斜めの流れへ'],['スマホを真下に向ける','机と平行に保つ'],['影を確認','自分の影が料理に入らないように']],marker(30,15,'皿の位置')+marker(70,87,'皿の位置')+line(15,20,85,80),'斜めになりすぎると皿の形が揃いにくい']

];
return list.map(([id,cat,name,sub,b,model,lens,height,angle,steps,marks,bad])=>{let badTransform=cat==='カフェ'?'translate(-10 -20) scale(1.25)':id==='wide'?'translate(20 -10) scale(.68)':'translate(-15 -24) scale(1.34)';const base=bg[b];const guides=grid+outline(model.shape+marks.replace(/<g stroke="none">[\s\S]*?<\/g>/g,''))+marks.match(/<g stroke="none">[\s\S]*?<\/g>/g)?.join('');const make=(ng=false)=>`<svg viewBox="0 0 100 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${name}の${ng?'避けたい構図':'構図見本'}">${base}${ng?group(model.art,badTransform):model.art}${grid}${ng?'':outline(model.shape)}</svg>`;return {id,cat,name,sub,lens,height,angle,steps,bad,guides,frameGrid:grid,frameArt:guides.slice(grid.length),outlineArt:outline(model.shape),markArt:outline(marks.replace(/<g stroke="none">[\s\S]*?<\/g>/g,''))+(marks.match(/<g stroke="none">[\s\S]*?<\/g>/g)||[]).join(''),make};});
})();

// Shooting-position lessons: deliberately independent of the camera/AI pipeline.
// Coordinates are schematic, never measurements of the user's actual position.
const KumaPositions=(()=>{
 const profiles={
 full:{kind:'person',height:'腰〜おへそ',distance:'2〜3mから調整',angle:'ほぼ水平',cy:94,ty:94,pose:'正面〜少し斜め。片足を軽く前へ。',check:'地面すれすれから見上げず、スマホを腰の高さまで上げる。',people:[[160,57,180]]},
 sit:{kind:'sit',height:'座った人の胸〜腰',distance:'1.5〜2.5mから調整',angle:'ほぼ水平・足の方向に少し斜め',cy:100,ty:100,pose:'体と足を斜め前へ。顔は撮影者へ。',check:'立ったまま真上から撮らず、しゃがんで座った人の高さに合わせる。',people:[[174,57,205]],camX:140},
 wide:{kind:'person',height:'腰〜おへそ',distance:'2〜3mから調整',angle:'水平〜わずかに上向き',cy:99,ty:87,pose:'2人は横並びで近づく。背景の中央付近に。',check:'0.5×で画面端に寄ると歪みやすい。2人が中央寄りになるように。',people:[[142,58,180],[180,58,180]],background:true,wide:true},
 park:{kind:'person',height:'腰の高さ',distance:'3〜5mから調整',angle:'ほぼ水平',cy:96,ty:96,pose:'建物の前で中央より少し右に立つ。',check:'建物の垂直線が傾くときは、上を向くより一歩後ろへ。',people:[[172,58,180]],background:true},
 upper:{kind:'person',height:'胸〜目線',distance:'1〜2mから調整（2×なら離れる）',angle:'ほぼ水平',cy:62,ty:62,pose:'肩を少し斜めに。小物は胸の近く。',check:'顔の近くにカメラを寄せすぎず、下からあおらない。',people:[[160,57,160]]},
 back:{kind:'person',height:'腰〜胸',distance:'2〜3mから調整',angle:'ほぼ水平',cy:83,ty:83,pose:'撮影者に背を向け、右前方へゆっくり歩く。',check:'後ろ姿の右側に進む先の余白を残す。斜め後ろからでもOK。',people:[[129,60,45]],walk:true},
 drink:{kind:'table',height:'机より30〜50cm上を目安に',distance:'手前のカップから40〜80cm目安',angle:'斜め下 約45°',cy:65,ty:108,pose:'カップを奥左と手前右にずらして置く。',check:'横一列に置かず、奥のカップが隠れない位置へ。',objects:[[120,50,'cup'],[203,91,'cup']]},
 triangle:{kind:'table',height:'机より30〜50cm上を目安に',distance:'手前の皿から40〜80cm目安',angle:'斜め下 約45°',cy:65,ty:108,pose:'奥に飲み物、手前にスイーツ2つ。',check:'3つの中心が三角形になるように並べる。',objects:[[160,43,'cup'],[112,90,'cake'],[208,90,'cake']],connect:true},
 diagonal:{kind:'table',height:'机より30〜50cm上を目安に',distance:'手前の皿から40〜80cm目安',angle:'斜め下 約45°',cy:65,ty:108,pose:'手前左にケーキ、奥右にドリンク。',check:'主役の皿が切れたり、ドリンクで隠れたりしないように。',objects:[[111,91,'cake'],[207,44,'cup']],connect:true},
 plush:{kind:'plush',height:'ぬいの目線',distance:'30〜80cmから調整',angle:'ほぼ水平',cy:91,ty:91,pose:'ぬいの顔をカメラへ。後ろに背景の余白。',check:'上から撮ると地面や机ばかり写る。ぬいの目線までスマホを下げる。',objects:[[160,62,'bear']]},
 wideSolo:{kind:'person',height:'腰の高さ',distance:'2〜4mから調整',angle:'水平〜わずかに上向き',cy:99,ty:87,pose:'人物は中央、背景を広く見せる。',check:'極端に低い位置や画面端を避ける。歪みが強ければ1×へ。',people:[[160,60,180]],background:true,wide:true},
 gate:{kind:'person',height:'腰の高さ',distance:'3〜5m以上を目安に調整',angle:'なるべく水平',cy:96,ty:96,pose:'シンボルの中心線に合わせて立つ。',check:'建物の頂点が切れるなら、スマホを大きく傾けず後ろへ移動。',people:[[160,65,180]],background:true,gate:true},
 streetSide:{kind:'person',height:'腰〜おへそ',distance:'2〜3mから調整',angle:'ほぼ水平',cy:94,ty:94,pose:'体・顔を右へ向け、片足を前に。',check:'人物の正面ではなく側面から撮る。右側に視線の先を残す。',people:[[112,58,90]],walk:true},
 couple:{kind:'person',height:'腰の高さ',distance:'2.5〜4mから調整',angle:'ほぼ水平',cy:96,ty:96,pose:'2人の肩を近づけ、身長差はそのまま。',check:'片方だけに寄らず、2人の中央の正面に立つ。',people:[[139,57,180],[181,57,180]]},
 singleDrink:{kind:'table',height:'机より30〜50cm上を目安に',distance:'カップから40〜80cm目安',angle:'斜め下 約45°',cy:65,ty:108,pose:'カップは右手前。左側に机と光の余白。',check:'カップを中心にしすぎず、窓からの光を横から入れる。',objects:[[205,86,'cup']],light:true},
 topCafe:{kind:'table',height:'皿の真上・机より40〜80cm目安',distance:'皿全体が入る高さに調整',angle:'真下 約90°',cy:38,ty:112,pose:'皿を奥左・手前右の対角に置く。',check:'スマホの背面と机を平行に。自分の影が入らない位置から腕を伸ばす。',objects:[[117,48,'cake'],[205,91,'cake']],overhead:true,connect:true}
 };
 const svg=(body,label)=>`<svg viewBox="0 0 320 174" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
 const path=(d,extra='')=>`<path d="${d}" ${extra}/>`;
 const line=(x,y,X,Y,extra='')=>`<path d="M${x} ${y}L${X} ${Y}" ${extra}/>`;
 const circle=(x,y,r,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
 const rect=(x,y,w,h,r=4,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${extra}/>`;
 const text=(x,y,s,extra='')=>`<text x="${x}" y="${y}" text-anchor="middle" ${extra}>${s}</text>`;
 const group=(s,t='')=>`<g ${t}>${s}</g>`;
 const arrow=(x,y,X,Y,cls='pos-axis')=>{const a=Math.atan2(Y-y,X-x),h=6;return line(x,y,X,Y,`class="${cls}"`)+path(`M${X-h*Math.cos(a-.55)} ${Y-h*Math.sin(a-.55)}L${X} ${Y}L${X-h*Math.cos(a+.55)} ${Y-h*Math.sin(a+.55)}`,`class="${cls}"`)};
 function personSide(x,y,seat=false,subject=true,camY=94,overhead=false,phoneX=92){
  const c=subject?'pos-subject':'pos-shooter';
  const headY=seat?72:(!subject&&camY>81?60:36),shoulder=headY+17,hip=seat?113:(!subject&&camY>81?112:94);
  let limbs;
  if(subject&&seat)limbs=path(`M${x} ${shoulder}L${x} 113L${x-25} 113L${x-25} 149H${x-36}M${x} 90L${x-16} 108L${x-28} 103`);
  else if(subject)limbs=path(`M${x} ${shoulder}V94L${x-8} 149H${x-17}M${x} 94L${x+8} 149H${x+17}M${x} ${shoulder+5}L${x-15} 89M${x} ${shoulder+5}L${x+13} 89`);
  else {const cx=phoneX;limbs=path(`M${x} ${shoulder}L${x-4} ${hip}L${x-17} 149H${x-25}M${x-4} ${hip}L${x+16} 149H${x+25}M${x} ${shoulder+2}L${overhead?130:x+19} ${overhead?49:camY+14}L${cx-5} ${camY+3}`);}
  return group(circle(x,headY,11)+limbs,`class="${c}"`);
 }
 function side(d){
  const x=245,table=d.kind==='table',plush=d.kind==='plush',seat=d.kind==='sit',over=d.overhead;
  let body=line(17,150,303,150,'class="pos-floor"');
  if(table||plush)body+=group(path(`M188 ${plush?118:114}H299M201 ${plush?118:114}V150M287 ${plush?118:114}V150`),'class="pos-furniture"');
  if(seat)body+=group(path('M236 95V117H266M264 117V150M236 117V150'),'class="pos-furniture"');
  if(table){body+=group(rect(244,101,18,13,2)+path('M262 104Q273 103 270 109Q267 113 262 111')+path('M211 113H239L235 105H217Z'),'class="pos-subject"');}
  else if(plush){body+=group(circle(235,79,6)+circle(255,79,6)+circle(245,89,13)+circle(245,107,10)+circle(235,115,5)+circle(255,115,5)+circle(241,88,1)+circle(249,88,1),'class="pos-subject"');}
  else {if(d.people?.length===2)body+=group(personSide(267,0,false,true),'opacity=".36"');body+=personSide(x,0,seat,true);}
  const cx=over?226:table?192:92,cy=d.cy;
  body+=personSide(over?140:table?145:48,0,false,false,d.cy,over,cx);
  // A small phone in side profile, rotated according to the optical axis.
  const tx=over?226:x,ty=d.ty;
  const axisAngle=Math.atan2(ty-cy,tx-cx)*180/Math.PI;
  body+=group(rect(-4,-12,8,24,2)+circle(1,-7,1.1),`class="pos-phone" transform="translate(${cx} ${cy}) rotate(${axisAngle})"`);
  body+=arrow(cx+(over?0:9),cy+(over?10:0),tx,ty,'pos-axis');
  if(table&&!over)body+=line(cx+7,cy,tx,cy,'class="pos-dash"');
  if(!over&&!table)body+=line(cx+4,cy,cx+4,149,'class="pos-dash"');
  body+=text(over?140:table?145:48,16,'撮影者','class="pos-label"')+text(table?253:245,16,table?'料理・小物':plush?'ぬい':seat?'座った人':d.people?.length===2?'2人':'被写体','class="pos-label"');
  if(over)body+=text(260,67,'真下','class="pos-note"');
  else if(table)body+=text(236,58,'約45°','class="pos-note"');
  else body+=text(166,cy-11,d.ty===d.cy?'ほぼ水平':'少し上向き','class="pos-note"');
  if(!over)body+=line(cx,160,245,160,'class="pos-dash"')+line(cx,156,cx,164,'class="pos-dash"')+line(245,156,245,164,'class="pos-dash"')+text(168,171,'距離の目安は下の説明へ','class="pos-small"');
  else body+=text(223,166,'机とスマホを平行に','class="pos-small"');
  return svg(body,'横から見た撮影位置。'+d.height+'、'+d.angle);
 }
 function topPerson(x,y,rot){return group(`<ellipse cx="0" cy="0" rx="18" ry="10"/><circle cx="0" cy="0" r="8"/><path d="M-4 -7L0 -13L4 -7" class="pos-face"/>`,`class="pos-subject" transform="translate(${x} ${y}) rotate(${rot})"`);}
 function topObject(x,y,kind){if(kind==='cup')return group(circle(x,y,10)+circle(x,y,6)+path(`M${x+10} ${y-4}q10 4 0 8`),'class="pos-subject"');if(kind==='bear')return group(circle(x-9,y-9,6)+circle(x+9,y-9,6)+circle(x,y,13)+circle(x-4,y,1)+circle(x+4,y,1),'class="pos-subject"');return group(circle(x,y,17)+path(`M${x-7} ${y+6}L${x+9} ${y+6}L${x} ${y-9}Z`),'class="pos-subject"');}
 function top(d){
  const camX=d.camX||160,camY=d.overhead?69:126;
  let b='';
  if(d.background)b+=group(rect(54,20,212,13,3)+text(160,29,d.gate?'建物の中心':'背景・景色','class="pos-small"'),'class="pos-background"');
  if(d.kind==='table')b+=rect(65,20,190,98,8,'class="pos-table"');
  if(!d.overhead){const w=d.wide?118:83;b+=path(`M${camX} ${camY}L${160-w} 27L${160+w} 27Z`,'class="pos-cone"')+arrow(camX,camY-3,160,40,'pos-axis');}
  if(d.connect&&d.objects){let coords=d.objects.map(a=>a.slice(0,2).join(' '));b+=path('M'+coords.join('L')+(coords.length===3?'Z':''),'class="pos-dash"');}
  if(d.people)for(const a of d.people)b+=topPerson(...a);
  if(d.objects)for(const a of d.objects)b+=topObject(...a);
  if(d.walk)b+=arrow(d.people[0][0]+19,d.people[0][1],244,d.people[0][1]-(d===profiles.back?20:0),'pos-axis')+text(230,82,d===profiles.back?'進む方向':'視線の先','class="pos-note"');
  if(d.light)b+=arrow(35,75,82,75,'pos-axis')+text(35,64,'窓の光','class="pos-small"');
  if(d.overhead){b+=group(rect(151,59,18,22,3)+circle(155,64,2),'class="pos-phone"')+line(160,91,160,135,'class="pos-dash"')+text(235,103,'真上に構える','class="pos-small"');}
  else b+=group(rect(camX-10,camY-4,20,8,2)+circle(camX-6,camY-1,1.2),'class="pos-phone"');
  const px=d.overhead?160:camX;
  b+=group(`<ellipse cx="${px}" cy="146" rx="19" ry="9"/>`+circle(px,146,8),'class="pos-shooter"')+text(px,168,'撮影者','class="pos-label"');
  if(d.people&&!d.walk)b+=text(160,88,d.people.length===2?'2人は中央寄り':'被写体','class="pos-small"');
  return svg(b,'真上から見た立ち位置。'+d.pose);
 }
 function render(id){const d=profiles[id];if(!d)return '';return `<section class="position-guide" aria-label="撮影者と被写体の位置関係"><h3>どこに立って、どう構える？</h3><p class="position-intro">ガイドに合わせる前に、カメラの高さと向きを確認。</p><div class="position-diagrams"><figure><figcaption>横から見た位置・高さ</figcaption>${side(d)}<div class="position-detail"><span>高さ：${d.height}</span><span>角度：${d.angle}</span><span>距離：${d.distance}</span></div></figure><figure><figcaption>真上から見た位置・向き</figcaption>${top(d)}<div class="position-detail"><span>${d.pose}</span></div><div class="position-legend"><i></i>撮影者 <i></i>被写体 <i></i>スマホ <i></i>向き・視線</div></figure></div><div class="position-check"><strong>ガイドが合っていても確認</strong><p>${d.check}</p></div><p class="position-foot">図と距離は目安です（縮尺は一定ではありません）。実際の体格・レンズ倍率・背景に合わせて調整してください。AIのOKはカメラの高さ・距離を保証するものではありません。</p></section>`;}
 return Object.freeze({render});
})();
