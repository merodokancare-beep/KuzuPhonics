import subprocess
import wave
import numpy as np
import os

os.makedirs("scratch/test_words", exist_ok=True)

test_script = """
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

Function Save-Utterance($name, $text) {
    $stream = Await ($synth.SynthesizeTextToStreamAsync($text)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[]($size)
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes("scratch/test_words/$name.wav", $bytes)
    $reader.Dispose()
    $stream.Dispose()
    Write-Host "Saved $name ($text)"
}

Save-Utterance 's' 'ssssssss'
Save-Utterance 'a' 'ant'
Save-Utterance 't' 'top'
Save-Utterance 'p' 'pan'
Save-Utterance 'm' 'mmmmmmmm'
Save-Utterance 'y' 'yak'
"""

with open("scratch/test_words.ps1", "w", encoding="utf-8") as f:
    f.write(test_script)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/test_words.ps1"], capture_output=True, text=True, encoding="utf-8")
print(res.stdout)
print(res.stderr)

