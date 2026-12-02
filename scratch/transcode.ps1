Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.Transcoding.MediaTranscoder, Windows.Media, ContentType=WindowsRuntime] | Out-Null
[Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media, ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime] | Out-Null

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
Function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    $netTask.Result
}

$inputPath = [System.IO.Path]::GetFullPath("scratch/tora_chant.mp4")
$outputPath = [System.IO.Path]::GetFullPath("scratch/tora_chant.wav")

if (Test-Path $outputPath) { Remove-Item $outputPath -Force }

$sourceFile = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($inputPath)) ([Windows.Storage.StorageFile])
$destFile = Await ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync((Split-Path $outputPath))) ([Windows.Storage.StorageFolder])
$targetFile = Await ($destFile.CreateFileAsync((Split-Path $outputPath -Leaf), [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])

$profile = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateWav([Windows.Media.MediaProperties.AudioEncodingQuality]::High)
$transcoder = New-Object Windows.Media.Transcoding.MediaTranscoder
$prepare = Await ($transcoder.PrepareFileTranscodeAsync($sourceFile, $targetFile, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])

if ($prepare.CanTranscode) {
    Write-Host "Starting transcode to WAV..."
    $action = $prepare.TranscodeAsync()
    $asTaskNoRes = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
    $netTask = $asTaskNoRes.Invoke($null, @($action))
    $netTask.Wait(-1) | Out-Null
    Write-Host "Transcode complete: scratch/tora_chant.wav"
} else {
    Write-Host "Cannot transcode: " $prepare.FailureReason
}

