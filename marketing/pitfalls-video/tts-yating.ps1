# 用 Windows 內建的「雅婷」（台灣中文）幫每一段旁白配音：powershell -File tts-yating.ps1
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$out = Join-Path $here 'audio\v2'
New-Item -ItemType Directory -Force $out | Out-Null
$scenes = Get-Content (Join-Path $here 'scenes.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$synth.Voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*Yating*' } | Select-Object -First 1
$synth.Options.SpeakingRate = 1.25

foreach ($s in $scenes) {
  $stream = Wait-Op ($synth.SynthesizeTextToStreamAsync($s.say)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $size = [uint32]$stream.Size
  $null = Wait-Op ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  [IO.File]::WriteAllBytes((Join-Path $out "$($s.id).wav"), $bytes)
  "$($s.id) $size"
}
