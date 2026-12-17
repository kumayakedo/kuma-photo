'use strict';
// Keep a stable camera viewport: the stage gets all space left after essential controls.
const cameraPage=$('cameraPage'),stage=$('frameStage');
const sceneDialog=$('sceneDialog'),settingsDialog=$('settingsDialog'),filterDialog=$('filterDialog'),zoomDialog=$('zoomDialog');
function closeSheet(d){if(d.open)d.close()}
function openSheet(d){if(!d.open)d.showModal()}
let statusTimer=null;
function syncCoach(){const sc=activeScene;$('sceneMiniTitle').textContent=drawing?'自作ガイドを作成中':sc?sc.name:source&&source!==video?'写真編集':'自由撮影';$('sceneMiniText').textContent=drawing?'画面を2点タップして線を追加':sc?$('sceneQuick').textContent:'ガイドや倍率を選んで撮影';$('sceneInfo').textContent=drawing?'完了':sc?'撮り方 ▾':'設定 ▾';$('sceneInfo').setAttribute('aria-label',drawing?'線の追加を終了':sc?'撮り方の詳細を開く':'詳細設定を開く');}
const statusOriginal=status;status=function(s){statusOriginal(s);const normal=/^(撮影できます|写真編集モード|書き出し完了)/.test(s);$('coach').classList.toggle('status-active',!normal);clearTimeout(statusTimer);if(!normal&&source)statusTimer=setTimeout(()=>{$('coach').classList.remove('status-active')},5000)};
const previousSelect=selectScene;selectScene=function(sc){previousSelect(sc);syncCoach()};
const beforeMode=setMode;setMode=function(s){beforeMode(s);if(s!==video)$('levelOverlay').hidden=true;syncCoach()};
const beforeRefresh=refreshGuide;refreshGuide=function(){beforeRefresh();syncCoach()};
$('sceneInfo').onclick=()=>{if(drawing){$('customGuide').click();syncCoach();return}if(activeScene)openSheet(sceneDialog);else openSettings()};
$('closeScene').onclick=()=>closeSheet(sceneDialog);
const sceneReviewHandler=$('sceneReview').onclick;$('sceneReview').onclick=()=>{closeSheet(sceneDialog);sceneReviewHandler()};
const sceneExampleHandler=$('sceneExample').onclick;$('sceneExample').onclick=()=>{closeSheet(sceneDialog);return sceneExampleHandler()};
function openSettings(){closeSheet(filterDialog);openSheet(settingsDialog)}
function openFilters(){closeSheet(settingsDialog);document.querySelector('[data-tab="filters"]').click();openSheet(filterDialog)}
$('settingsQuick').onclick=openSettings;$('filterQuick').onclick=openFilters;$('closeSettings').onclick=()=>closeSheet(settingsDialog);$('closeFilter').onclick=()=>closeSheet(filterDialog);
for(const id of ['customGuide','showCustom','import','backCamera','help']){const el=$(id),prior=el.onclick;el.onclick=(...args)=>{closeSheet(settingsDialog);const ret=prior?.(...args);syncCoach();return ret}}
$('zoomMore').onclick=()=>openSheet(zoomDialog);$('closeZoom').onclick=()=>closeSheet(zoomDialog);
// Auto-close the transient sheets when navigating away, without altering framing.
const showPageBefore=showPage;showPage=function(page){if(page!=='cameraPage'){stopLevel();closeSheet(sceneDialog);closeSheet(settingsDialog);closeSheet(filterDialog);closeSheet(zoomDialog)}showPageBefore(page);if(page==='cameraPage'){syncCoach();startLevel();requestAnimationFrame(layout)}};
if('ResizeObserver' in window)new ResizeObserver(()=>{if(!cameraPage.hidden)layout()}).observe(stage);
window.visualViewport?.addEventListener('resize',()=>{if(!cameraPage.hidden)layout()});
syncCoach();
