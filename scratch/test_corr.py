import subprocess
import wave
import numpy as np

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

Function Save-Ssml($name, $ssml) {
    $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[]($size)
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes("scratch/check_$name.wav", $bytes)
}

Save-Ssml 'phoneme_t' "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><phoneme alphabet='ipa' ph='t'>a</phoneme></speak>"
Save-Ssml 'text_t' "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'>t</speak>"
Save-Ssml 'fallback_a' "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'>a</speak>"
"""

with open("scratch/check_synthesis.ps1", "w", encoding="utf-8") as f:
    f.write(script)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/check_synthesis.ps1"], capture_output=True, text=True)

# Compare cross-correlation between phoneme_t and fallback_a
with wave.open("scratch/check_phoneme_t.wav", 'rb') as w1, wave.open("scratch/check_fallback_a.wav", 'rb') as w2:
    d1 = np.frombuffer(w1.readframes(w1.getnframes()), dtype=np.int16).astype(np.float32)
    d2 = np.frombuffer(w2.readframes(w2.getnframes()), dtype=np.int16).astype(np.float32)
    min_len = min(len(d1), len(d2))
    corr = np.corrcoef(d1[:min_len], d2[:min_len])[0, 1]
    print(f"Correlation between phoneme_t and fallback_a: {corr:.4f}")

with wave.open("scratch/check_phoneme_t.wav", 'rb') as w1, wave.open("scratch/check_text_t.wav", 'rb') as w2:
    d1 = np.frombuffer(w1.readframes(w1.getnframes()), dtype=np.int16).astype(np.float32)
    d2 = np.frombuffer(w2.readframes(w2.getnframes()), dtype=np.int16).astype(np.float32)
    min_len = min(len(d1), len(d2))
    corr = np.corrcoef(d1[:min_len], d2[:min_len])[0, 1]
    print(f"Correlation between phoneme_t and text_t: {corr:.4f}")

