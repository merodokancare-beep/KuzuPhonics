import subprocess

ps_code = """
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
Function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    $netTask.Result
}

Function Test-Chant($voiceName, $filename, $ssmlText) {
    $synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
    $voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like "*$voiceName*" } | Select-Object -First 1
    $synth.Voice = $voice
    $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssmlText)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[]($size)
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes("scratch/$filename.wav", $bytes)
    $reader.Dispose()
    $stream.Dispose()
    Write-Host "Created scratch/$filename.wav with $voiceName"
}

$ssmlA_Zira = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='1.02' pitch='+5%'>A! <break time='180ms'/> a, a, apple!</prosody></speak>"
$ssmlA_Susan = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='1.02' pitch='+5%'>A! <break time='180ms'/> a, a, apple!</prosody></speak>"
$ssmlS_Zira = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='1.02' pitch='+5%'>S! <break time='180ms'/> s, s, sun!</prosody></speak>"
$ssmlB_Zira = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='1.02' pitch='+5%'>B! <break time='180ms'/> b, b, ball!</prosody></speak>"

Test-Chant "Zira" "test_a_zira" $ssmlA_Zira
Test-Chant "Susan" "test_a_susan" $ssmlA_Susan
Test-Chant "Zira" "test_s_zira" $ssmlS_zira
Test-Chant "Zira" "test_b_zira" $ssmlB_zira
"""

with open("scratch/test_tora.ps1", "w", encoding="utf-8") as f:
    f.write(ps_code)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/test_tora.ps1"], capture_output=True, text=True, encoding="utf-8")
print(res.stdout)
if res.stderr:
    print(res.stderr)

