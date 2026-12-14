$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$root = Join-Path $PSScriptRoot 'ai-assets'
$tmp = Join-Path $PSScriptRoot 'ai-assets-downloading'
$cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21'
$items = [ordered]@{
 'vision_bundle.mjs' = "$cdn/vision_bundle.mjs"
 'wasm/vision_wasm_internal.js' = "$cdn/wasm/vision_wasm_internal.js"
 'wasm/vision_wasm_internal.wasm' = "$cdn/wasm/vision_wasm_internal.wasm"
 'wasm/vision_wasm_nosimd_internal.js' = "$cdn/wasm/vision_wasm_nosimd_internal.js"
 'wasm/vision_wasm_nosimd_internal.wasm' = "$cdn/wasm/vision_wasm_nosimd_internal.wasm"
 'pose_landmarker_lite.task' = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
 'LICENSE.txt' = 'https://raw.githubusercontent.com/google-ai-edge/mediapipe/v0.10.21/LICENSE'
}
try {
 if(Test-Path $tmp){Remove-Item -Recurse -Force $tmp}
 New-Item -ItemType Directory -Path (Join-Path $tmp 'wasm') -Force | Out-Null
 foreach($item in $items.GetEnumerator()){
   Write-Host ('Downloading ' + $item.Key)
   $dest=Join-Path $tmp $item.Key
   Invoke-WebRequest -UseBasicParsing -Uri $item.Value -OutFile $dest
   if((Get-Item $dest).Length -lt 1000){throw ('Incomplete file: '+$item.Key)}
 }
 @('MediaPipe Tasks Vision 0.10.21 (Google), Apache License 2.0.','Model: MediaPipe Pose Landmarker Lite, float16/1.','Sources:') + ($items.GetEnumerator() | ForEach-Object { $_.Key + ': ' + $_.Value }) | Set-Content -Encoding UTF8 (Join-Path $tmp 'SOURCES.txt')
 if(Test-Path $root){Remove-Item -Recurse -Force $root}
 Move-Item $tmp $root
 Write-Host 'Done.'
 exit 0
} catch { Write-Host $_ -ForegroundColor Red; if(Test-Path $tmp){Remove-Item -Recurse -Force $tmp}; exit 1 }
