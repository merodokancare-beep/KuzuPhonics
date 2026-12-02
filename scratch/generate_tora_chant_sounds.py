import subprocess
import os
import wave
import numpy as np

CHANTED_SOUNDS = [
    # Group 1
    ("s", "S! s, s, sun!"),
    ("a", "A! a, a, apple!"),
    ("t", "T! t, t, tree!"),
    ("i", "I! i, i, igloo!"),
    ("p", "P! p, p, panda!"),
    ("n", "N! n, n, net!"),

    # Group 2
    ("ck", "C and K! k, k, kite!"),
    ("e", "E! eh, eh, egg!"),
    ("h", "H! h, h, hat!"),
    ("r", "R! r, r, rabbit!"),
    ("m", "M! m, m, monkey!"),
    ("d", "D! d, d, drum!"),

    # Group 3
    ("g", "G! g, g, goat!"),
    ("o", "O! o, o, orange!"),
    ("u", "U! uh, uh, umbrella!"),
    ("l", "L! l, l, leaf!"),
    ("f", "F! f, f, fish!"),
    ("b", "B! b, b, ball!"),

    # Group 4
    ("ai", "A-I! ai, ai, rain!"),
    ("j", "J! j, j, jug!"),
    ("oa", "O-A! oa, oa, goat!"),
    ("ie", "I-E! ie, ie, kite!"),
    ("ee", "E-E! ee, ee, tree!"),
    ("or", "O-R! or, or, corn!"),

    # Group 5
    ("z", "Z! z, z, zebra!"),
    ("w", "W! w, w, wind!"),
    ("ng", "N-G! ng, ng, ring!"),
    ("v", "V! v, v, van!"),
    ("oo_short", "O-O! oo, oo, book!"),
    ("oo_long", "O-O! oo, oo, moon!"),

    # Group 6
    ("y", "Y! y, y, yak!"),
    ("x", "X! ks, ks, box!"),
    ("ch", "C-H! ch, ch, chair!"),
    ("sh", "S-H! sh, sh, sheep!"),
    ("th_unvoiced", "T-H! th, th, thumb!"),
    ("th_voiced", "T-H! th, th, this!"),

    # Group 7
    ("qu", "Q-U! qu, qu, queen!"),
    ("ou", "O-U! ou, ou, cloud!"),
    ("oi", "O-I! oi, oi, coin!"),
    ("ue", "U-E! ue, ue, blue!"),
    ("er", "E-R! er, er, herb!"),
    ("ar", "A-R! ar, ar, star!"),
]

raw_dir = r"scratch\phonemes_chant_raw"
final_dir = r"d:\Bhawani Works\Project All\Mobile APP Development\mobile-app\assets\phonemes"
os.makedirs(raw_dir, exist_ok=True)
os.makedirs(final_dir, exist_ok=True)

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
if (-not $voice) {
    $voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*Susan*' } | Select-Object -First 1
}
$synth.Voice = $voice
Write-Host "Using Voice: " $synth.Voice.DisplayName

Function Export-Sound($code, $text) {
    $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='1.0' pitch='+4%'>$text</prosody></speak>"
    $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[]($size)
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes("scratch/phonemes_chant_raw/$code.wav", $bytes)
    $reader.Dispose()
    $stream.Dispose()
    Write-Host "Exported $code -> $text"
}
"""

for code, text in CHANTED_SOUNDS:
    safe_text = text.replace("'", "''")
    ps_script += f'\nExport-Sound "{code}" "{safe_text}"'

with open("scratch/export_chant_sounds.ps1", "w", encoding="utf-8") as f:
    f.write(ps_script)

print("Starting speech synthesis for all 42 Tora-style Phonics Chant sounds...")
res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/export_chant_sounds.ps1"], capture_output=True, text=True, encoding="utf-8")
print(res.stdout[-300:])
if res.stderr:
    print("PS STDERR:", res.stderr)

# Normalize and copy to final_dir
print("Normalizing waveforms...")
for code, _ in CHANTED_SOUNDS:
    raw_path = os.path.join(raw_dir, f"{code}.wav")
    final_path = os.path.join(final_dir, f"{code}.wav")
    if not os.path.exists(raw_path):
        continue
    with wave.open(raw_path, 'rb') as wf:
        sr = wf.getframerate()
        nframes = wf.getnframes()
        data = np.frombuffer(wf.readframes(nframes), dtype=np.int16).astype(np.float32) / 32768.0

    thresh = max(np.max(np.abs(data)) * 0.04, 0.003)
    idx = np.where(np.abs(data) > thresh)[0]
    if len(idx) > 10:
        start_idx = max(0, idx[0] - int(0.02 * sr))
        end_idx = min(len(data), idx[-1] + int(0.04 * sr))
        active = data[start_idx:end_idx].copy()
        fi = min(int(0.015 * sr), len(active) // 6)
        fo = min(int(0.030 * sr), len(active) // 6)
        if fi > 0: active[:fi] *= np.linspace(0.0, 1.0, fi)
        if fo > 0: active[-fo:] *= np.linspace(1.0, 0.0, fo)
        peak = np.max(np.abs(active))
        if peak > 1e-5: active = active * (0.90 / peak)
        out_int16 = np.clip(active * 32767.0, -32768, 32767).astype(np.int16)
        with wave.open(final_path, 'wb') as out_wf:
            out_wf.setnchannels(1)
            out_wf.setsampwidth(2)
            out_wf.setframerate(sr)
            out_wf.writeframes(out_int16.tobytes())

print("Successfully generated all 42 Tora the Teacher style Phonics Chant sounds!")
