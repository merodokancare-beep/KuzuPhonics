import subprocess

script = """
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
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*Susan*' } | Select-Object -First 1
$synth.Voice = $voice

# Try synthesizing SSML with <phoneme alphabet='ipa' ph='...'>a</phoneme>
$ssml_t = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='0.85'><phoneme alphabet='ipa' ph='t'>a</phoneme></prosody></speak>"
$ssml_p = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='0.85'><phoneme alphabet='ipa' ph='p'>a</phoneme></prosody></speak>"

try {
    $streamT = Await ($synth.SynthesizeSsmlToStreamAsync($ssml_t)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    Write-Host "Stream T size:" $streamT.Size
    $streamP = Await ($synth.SynthesizeSsmlToStreamAsync($ssml_p)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    Write-Host "Stream P size:" $streamP.Size
} catch {
    Write-Host "Error:" $_
}
"""

with open("scratch/test_ssml.ps1", "w", encoding="utf-8") as f:
    f.write(script)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/test_ssml.ps1"], capture_output=True, text=True)
print(res.stdout)
print(res.stderr)

