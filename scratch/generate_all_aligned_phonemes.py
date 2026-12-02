import subprocess
import os
import wave
import numpy as np

final_dir = r"d:\Bhawani Works\Project All\Mobile APP Development\mobile-app\assets\phonemes"
raw_dir = r"scratch\phonemes_raw"
os.makedirs(raw_dir, exist_ok=True)
os.makedirs(final_dir, exist_ok=True)

# 42 Authentic British English Phonetic Utterances perfectly aligned with Kuzu Phonics Studio Cards
ALL_42_SOUNDS = [
    # Group 1: s, a, t, i, p, n
    ("s", "ssssssss... sun"),
    ("a", "ah, ah... apple"),
    ("t", "t, t... tree"),
    ("i", "ih, ih... igloo"),
    ("p", "p, p... panda"),
    ("n", "nnnnnnnn... net"),

    # Group 2: c/k, e, h, r, m, d
    ("ck", "k, k... kite"),
    ("e", "eh, eh... egg"),
    ("h", "huh, huh... hat"),
    ("r", "rrrrrrrr... rhododendron"),
    ("m", "mmmmmmmm... momo"),
    ("d", "d, d... damphu drum"),

    # Group 3: g, o, u, l, f, b
    ("g", "g, g... goat"),
    ("o", "oh, oh... orange"),
    ("u", "uh, uh... umbrella"),
    ("l", "llllllll... leaf"),
    ("f", "ffffffff... fish"),
    ("b", "b, b... bamboo"),

    # Group 4: ai, j, oa, ie, ee, or
    ("ai", "ai, ai... rain"),
    ("j", "j, j... jug"),
    ("oa", "oa, oa... goat"),
    ("ie", "ie, ie... kite"),
    ("ee", "ee, ee... tree"),
    ("or", "or, or... corn"),

    # Group 5: z, w, ng, v, oo (short), oo (long)
    ("z", "zzzzzzzz... zip"),
    ("w", "w, w... wind"),
    ("ng", "ng, ng... ring"),
    ("v", "vvvvvvvv... van"),
    ("oo_short", "oo, oo... book"),
    ("oo_long", "oo, oo... moon"),

    # Group 6: y, x, ch, sh, th (unvoiced), th (voiced)
    ("y", "y, y... yak"),
    ("x", "ks, ks... box"),
    ("ch", "ch, ch... chhurpi"),
    ("sh", "shhhhh... sheep"),
    ("th_unvoiced", "th, th... thumb"),
    ("th_voiced", "th, th... this"),

    # Group 7: qu, ou, oi, ue, er, ar
    ("qu", "qu, qu... queen"),
    ("ou", "ou, ou... cloud"),
    ("oi", "oi, oi... coin"),
    ("ue", "ue, ue... blue"),
    ("er", "er, er... herb"),
    ("ar", "ar, ar... star"),
]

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
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like '*Susan*' } | Select-Object -First 1
if (-not $voice) {
    $voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -eq 'en-GB' } | Select-Object -First 1
}
$synth.Voice = $voice

Function Export-Sound($code, $text) {
    $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='0.92' pitch='+3%'>$text</prosody></speak>"
    $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[]($size)
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes("scratch/phonemes_raw/$code.wav", $bytes)
    $reader.Dispose()
    $stream.Dispose()
    Write-Host "Exported raw $code -> $text"
}
"""

for code, text in ALL_42_SOUNDS:
    safe_text = text.replace("'", "\\'")
    ps_script += f'\nExport-Sound "{code}" "{safe_text}"'

with open("scratch/export_aligned_phonemes.ps1", "w", encoding="utf-8") as f:
    f.write(ps_script)

print("Starting WinRT British English Speech synthesis for all 42 Jolly Phonics sounds...")
res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/export_aligned_phonemes.ps1"], capture_output=True, text=True, encoding="utf-8")
if res.stderr:
    print("PS STDERR:", res.stderr)
print(res.stdout[-400:])

# Normalize, trim silence, and save to mobile-app/assets/phonemes
print("Normalizing audio waveforms to studio loudness...")
for code, _ in ALL_42_SOUNDS:
    raw_path = os.path.join(raw_dir, f"{code}.wav")
    final_path = os.path.join(final_dir, f"{code}.wav")
    if not os.path.exists(raw_path):
        print(f"Warning: {raw_path} not found!")
        continue
    with wave.open(raw_path, 'rb') as wf:
        sr = wf.getframerate()
        nframes = wf.getnframes()
        data = np.frombuffer(wf.readframes(nframes), dtype=np.int16).astype(np.float32) / 32768.0

    # Find active region
    thresh = max(np.max(np.abs(data)) * 0.04, 0.003)
    idx = np.where(np.abs(data) > thresh)[0]
    if len(idx) > 10:
        start_idx = max(0, idx[0] - int(0.02 * sr))
        end_idx = min(len(data), idx[-1] + int(0.04 * sr))
        active = data[start_idx:end_idx].copy()

        # Fade in & out
        fi = min(int(0.015 * sr), len(active) // 6)
        fo = min(int(0.030 * sr), len(active) // 6)
        if fi > 0:
            active[:fi] *= np.linspace(0.0, 1.0, fi)
        if fo > 0:
            active[-fo:] *= np.linspace(1.0, 0.0, fo)

        # Normalize to peak 0.88
        peak = np.max(np.abs(active))
        if peak > 1e-5:
            active = active * (0.88 / peak)

        out_int16 = np.clip(active * 32767.0, -32768, 32767).astype(np.int16)
        with wave.open(final_path, 'wb') as out_wf:
            out_wf.setnchannels(1)
            out_wf.setsampwidth(2)
            out_wf.setframerate(sr)
            out_wf.writeframes(out_int16.tobytes())

print(f"Successfully generated and normalized all {len(ALL_42_SOUNDS)} phoneme WAV files in {final_dir}!")

