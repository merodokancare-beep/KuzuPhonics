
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

Export-Sound "ch" "ch, ch, ch! chair!"
Export-Sound "sh" "sh, sh, sh! sheep!"
Export-Sound "th_unvoiced" "th, th, th! thumb!"
Export-Sound "th_voiced" "th, th, th! this!"
Export-Sound "ng" "ng, ng, ng! ring!"
Export-Sound "ai" "ai, ai, ai! rain!"
Export-Sound "ee" "ee, ee, ee! tree!"
Export-Sound "oa" "oa, oa, oa! boat!"
Export-Sound "ie" "ie, ie, ie! kite!"
Export-Sound "or" "or, or, or! corn!"
Export-Sound "ar" "ar, ar, ar! star!"
Export-Sound "er" "er, er, er! herb!"
Export-Sound "ou" "ou, ou, ou! cloud!"
Export-Sound "oi" "oi, oi, oi! coin!"
Export-Sound "ue" "ue, ue, ue! blue!"
Export-Sound "oo_short" "oo, oo, oo! book!"
Export-Sound "oo_long" "oo, oo, oo! moon!"