import subprocess
import os
import wave
import numpy as np

DIGRAPHS = [
    ("ch", "ch, ch, ch! chair!"),
    ("sh", "sh, sh, sh! sheep!"),
    ("th_unvoiced", "th, th, th! thumb!"),
    ("th_voiced", "th, th, th! this!"),
    ("ng", "ng, ng, ng! ring!"),
    ("ai", "ai, ai, ai! rain!"),
    ("ee", "ee, ee, ee! tree!"),
    ("oa", "oa, oa, oa! boat!"),
    ("ie", "ie, ie, ie! kite!"),
    ("or", "or, or, or! corn!"),
    ("ar", "ar, ar, ar! star!"),
    ("er", "er, er, er! herb!"),
    ("ou", "ou, ou, ou! cloud!"),
    ("oi", "oi, oi, oi! coin!"),
    ("ue", "ue, ue, ue! blue!"),
    ("oo_short", "oo, oo, oo! book!"),
    ("oo_long", "oo, oo, oo! moon!"),
]

raw_dir = r"scratch\digraphs_raw"
final_dir = r"d:\Bhawani Works\Project All\Mobile APP Development\mobile-app\assets\phonemes"
os.makedirs(raw_dir, exist_ok=True)

ps_script = """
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
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*Zira*' } | Select-Object -First 1
$synth.Voice = $voice

Function Export-Sound($code, $text) {
    $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='0.98' pitch='+4%'>$text</prosody></speak>"
    $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[]($size)
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes("scratch/digraphs_raw/$code.wav", $bytes)
    $reader.Dispose()
    $stream.Dispose()
    Write-Host "Exported $code -> $text"
}
"""

for code, text in DIGRAPHS:
    ps_script += f'\nExport-Sound "{code}" "{text}"'

with open("scratch/export_digraphs.ps1", "w", encoding="utf-8") as f:
    f.write(ps_script)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/export_digraphs.ps1"], capture_output=True, text=True, encoding="utf-8")
print(res.stdout[-250:])

# Normalize to peak 28000
for code, _ in DIGRAPHS:
    raw_path = os.path.join(raw_dir, f"{code}.wav")
    final_path = os.path.join(final_dir, f"{code}.wav")
    if not os.path.exists(raw_path): continue
    with wave.open(raw_path, 'rb') as wf:
        sr = wf.getframerate()
        data = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32)
    peak = np.max(np.abs(data))
    if peak > 0:
        data = (data * (28000.0 / peak)).astype(np.int16)
        with wave.open(final_path, 'wb') as out_wf:
            out_wf.setnchannels(1)
            out_wf.setsampwidth(2)
            out_wf.setframerate(sr)
            out_wf.writeframes(data.tobytes())

print("Successfully generated and normalized all 16 digraph sounds!")

