import subprocess

script = """
Add-Type -AssemblyName System.Speech
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$player = New-Object System.Media.SoundPlayer
$letters = @('s', 'a', 't', 'p', 'm', 'y')
foreach ($l in $letters) {
    $path = "mobile-app/assets/phonemes/$l.wav"
    Write-Host "File: $path exists? " (Test-Path $path)
}
"""

with open("scratch/test_paths.ps1", "w") as f:
    f.write(script)

res = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", "scratch/test_paths.ps1"], capture_output=True, text=True)
print(res.stdout)

