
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

Export-Sound "s" "S! s, s, sun!"
Export-Sound "a" "A! a, a, apple!"
Export-Sound "t" "T! t, t, tree!"
Export-Sound "i" "I! i, i, igloo!"
Export-Sound "p" "P! p, p, panda!"
Export-Sound "n" "N! n, n, net!"
Export-Sound "ck" "C and K! k, k, kite!"
Export-Sound "e" "E! eh, eh, egg!"
Export-Sound "h" "H! h, h, hat!"
Export-Sound "r" "R! r, r, rabbit!"
Export-Sound "m" "M! m, m, monkey!"
Export-Sound "d" "D! d, d, drum!"
Export-Sound "g" "G! g, g, goat!"
Export-Sound "o" "O! o, o, orange!"
Export-Sound "u" "U! uh, uh, umbrella!"
Export-Sound "l" "L! l, l, leaf!"
Export-Sound "f" "F! f, f, fish!"
Export-Sound "b" "B! b, b, ball!"
Export-Sound "ai" "A-I! ai, ai, rain!"
Export-Sound "j" "J! j, j, jug!"
Export-Sound "oa" "O-A! oa, oa, goat!"
Export-Sound "ie" "I-E! ie, ie, kite!"
Export-Sound "ee" "E-E! ee, ee, tree!"
Export-Sound "or" "O-R! or, or, corn!"
Export-Sound "z" "Z! z, z, zebra!"
Export-Sound "w" "W! w, w, wind!"
Export-Sound "ng" "N-G! ng, ng, ring!"
Export-Sound "v" "V! v, v, van!"
Export-Sound "oo_short" "O-O! oo, oo, book!"
Export-Sound "oo_long" "O-O! oo, oo, moon!"
Export-Sound "y" "Y! y, y, yak!"
Export-Sound "x" "X! ks, ks, box!"
Export-Sound "ch" "C-H! ch, ch, chair!"
Export-Sound "sh" "S-H! sh, sh, sheep!"
Export-Sound "th_unvoiced" "T-H! th, th, thumb!"
Export-Sound "th_voiced" "T-H! th, th, this!"
Export-Sound "qu" "Q-U! qu, qu, queen!"
Export-Sound "ou" "O-U! ou, ou, cloud!"
Export-Sound "oi" "O-I! oi, oi, coin!"
Export-Sound "ue" "U-E! ue, ue, blue!"
Export-Sound "er" "E-R! er, er, herb!"
Export-Sound "ar" "A-R! ar, ar, star!"