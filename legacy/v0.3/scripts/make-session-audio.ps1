$ErrorActionPreference = 'Stop'
$assetDir = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../src/assets/session'))
New-Item -ItemType Directory -Path $assetDir -Force | Out-Null
$speaker = New-Object -ComObject SAPI.SpVoice
$voice = New-Object -ComObject SAPI.SpObjectToken
$voice.SetId('HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech\Voices\Tokens\TTS_MS_ZH-CN_HUIHUI_11.0', '', $false)
$speaker.Voice = $voice
$lines = @('现在可以结束了。你可以离开房间。', '好的。杯子我留在这里。', '我没有说过。', '没有问题，可以继续。')
for ($i = 0; $i -lt $lines.Count; $i++) {
    $stream = New-Object -ComObject SAPI.SpFileStream
    $stream.Format.Type = 18
    $stream.Open((Join-Path $assetDir "voice-$i.wav"), 3, $false)
    $speaker.AudioOutputStream = $stream
    $speaker.Rate = if ($i -eq 0) { 0 } else { -1 }
    $speaker.Volume = 76
    [void]$speaker.Speak($lines[$i])
    $stream.Close()
}
$voice.GetDescription() | Set-Content -LiteralPath (Join-Path $assetDir 'voice-credit.txt') -Encoding utf8
python (Join-Path $PSScriptRoot 'mix-session-audio.py')
if ($LASTEXITCODE -ne 0) { throw 'Audio asset rendering failed.' }
