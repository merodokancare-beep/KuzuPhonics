import subprocess

ps_test = """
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

Function Export($filename, $voiceName, $ssml) {
    $voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like "*$voiceName*" } | Select-Object -First 1
    $synth.Voice = $voice
    $stream = Await ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $loaded = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[]($size)
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes("scratch/$filename.wav", $bytes)
    Write-Host "Created scratch/$filename.wav ($voiceName)"
}

# Version 1: 3 pure phonemes + sample word: /ae/ /ae/ /ae/ apple!
$ssml1_zira = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='0.95'><phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='160ms'/> <phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='160ms'/> <phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='220ms'/> apple!</prosody></speak>"
$ssml1_susan = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='0.95'><phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='160ms'/> <phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='160ms'/> <phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='220ms'/> apple!</prosody></speak>"

# Version 2: pure 3 phonemes ONLY: /ae/ /ae/ /ae/
$ssml2_zira = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='0.95'><phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='200ms'/> <phoneme alphabet='ipa' ph='æ'>a</phoneme> <break time='200ms'/> <phoneme alphabet='ipa' ph='æ'>a</phoneme></prosody></speak>"

# Test s: /s/ /s/ /s/
$ssml_s_zira = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='0.95'><phoneme alphabet='ipa' ph='s'>s</phoneme> <break time='200ms'/> <phoneme alphabet='ipa' ph='s'>s</phoneme> <break time='200ms'/> <phoneme alphabet='ipa' ph='s'>s</phoneme> <break time='220ms'/> sun!</prosody></speak>"

# Test t: /t/ /t/ /t/
$ssml_t_zira = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody rate='0.95'><phoneme alphabet='ipa' ph='t'>t</phoneme> <break time='200ms'/> <phoneme alphabet='ipa' ph='t'>t</phoneme> <break time='200ms'/> <phoneme alphabet='ipa' ph='t'>t</phoneme> <break time='220ms'/> tree!</prosody></speak>"

Export "test_v1_zira" "Zira" $ssml1_zira
Export "test_v1_susan" "Susan" $ssml1_susan
Export "test_v2_zira" "Zira" $ssml2_zira
Export "test_s_zira" "Zira" $ssml_s_zira
Export "test_t_zira" "Zira" $ssml_t_zira
"""

with open("scratch/run_ipa_test.ps1", "w", encoding="utf-8") as f:
    f.write(ps_test)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/run_ipa_test.ps1"], capture_output=True, text=True, encoding="utf-8")
print(res.stdout)
if res.stderr:
    print(res.stderr)

