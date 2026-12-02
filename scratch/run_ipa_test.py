import subprocess
import os

test_ps = """
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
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

Function Test-Phoneme($ipa, $fallbackText) {
    # Test valid XML SSML with numeric XML character entity
    $entity = ""
    foreach ($char in $ipa.ToCharArray()) {
        $val = [int][char]$char
        if ($val -gt 127) {
            $entity += "&#$val;"
        } else {
            $entity += $char
        }
    }
    $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><phoneme alphabet='ipa' ph='$entity'>$fallbackText</phoneme></speak>"
    try {
        $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
        Write-Host "Success for IPA $ipa -> stream size: $($stream.Size)"
        $stream.Dispose()
    } catch {
        Write-Host "Failed for IPA $ipa : $_"
    }
}

Test-Phoneme "s" "sss"
Test-Phoneme "æ" "cat"
Test-Phoneme "t" "top"
Test-Phoneme "p" "pan"
Test-Phoneme "m" "mmm"
Test-Phoneme "j" "yak"
"""

with open("scratch/test_ipa_valid.ps1", "w", encoding="utf-8") as f:
    f.write(test_ps)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/test_ipa_valid.ps1"], capture_output=True, text=True, encoding="utf-8")
print(res.stdout)
print(res.stderr)

