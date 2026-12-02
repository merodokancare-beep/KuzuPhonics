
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

Export-Sound "s" "ssssssss... sun"
Export-Sound "a" "ah, ah... apple"
Export-Sound "t" "t, t... tree"
Export-Sound "i" "ih, ih... igloo"
Export-Sound "p" "p, p... panda"
Export-Sound "n" "nnnnnnnn... net"
Export-Sound "ck" "k, k... kite"
Export-Sound "e" "eh, eh... egg"
Export-Sound "h" "huh, huh... hat"
Export-Sound "r" "rrrrrrrr... rhododendron"
Export-Sound "m" "mmmmmmmm... momo"
Export-Sound "d" "d, d... damphu drum"
Export-Sound "g" "g, g... goat"
Export-Sound "o" "oh, oh... orange"
Export-Sound "u" "uh, uh... umbrella"
Export-Sound "l" "llllllll... leaf"
Export-Sound "f" "ffffffff... fish"
Export-Sound "b" "b, b... bamboo"
Export-Sound "ai" "ai, ai... rain"
Export-Sound "j" "j, j... jug"
Export-Sound "oa" "oa, oa... goat"
Export-Sound "ie" "ie, ie... kite"
Export-Sound "ee" "ee, ee... tree"
Export-Sound "or" "or, or... corn"
Export-Sound "z" "zzzzzzzz... zip"
Export-Sound "w" "w, w... wind"
Export-Sound "ng" "ng, ng... ring"
Export-Sound "v" "vvvvvvvv... van"
Export-Sound "oo_short" "oo, oo... book"
Export-Sound "oo_long" "oo, oo... moon"
Export-Sound "y" "y, y... yak"
Export-Sound "x" "ks, ks... box"
Export-Sound "ch" "ch, ch... chhurpi"
Export-Sound "sh" "shhhhh... sheep"
Export-Sound "th_unvoiced" "th, th... thumb"
Export-Sound "th_voiced" "th, th... this"
Export-Sound "qu" "qu, qu... queen"
Export-Sound "ou" "ou, ou... cloud"
Export-Sound "oi" "oi, oi... coin"
Export-Sound "ue" "ue, ue... blue"
Export-Sound "er" "er, er... herb"
Export-Sound "ar" "ar, ar... star"