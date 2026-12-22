$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) {
    throw 'Der C#-Compiler von .NET Framework fehlt.'
}
$launcher = Join-Path $PSScriptRoot 'TwinVis Studio.exe'
$source = Join-Path $PSScriptRoot 'TwinVisLauncher.cs'
$version = (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'VERSION') -Raw).Trim()
if ($version -notmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-rc\.[1-9]\d*)?$') { throw 'Ungültige Versionsnummer.' }
$assemblyVersion = ($version -split '-')[0] + '.0'
$versionSource = Join-Path ([System.IO.Path]::GetTempPath()) "TwinVis-$([guid]::NewGuid().ToString('N')).cs"
try {
    @"
[assembly: System.Reflection.AssemblyTitle("TwinVis Studio")]
[assembly: System.Reflection.AssemblyProduct("TwinVis Studio")]
[assembly: System.Reflection.AssemblyVersion("$assemblyVersion")]
[assembly: System.Reflection.AssemblyFileVersion("$assemblyVersion")]
[assembly: System.Reflection.AssemblyInformationalVersion("$version")]
"@ | Set-Content -LiteralPath $versionSource -Encoding ascii
    & $compiler /nologo /target:winexe /platform:x64 /optimize+ /reference:System.Windows.Forms.dll "/out:$launcher" $source $versionSource
    if ($LASTEXITCODE -ne 0) { throw 'TwinVis Studio.exe konnte nicht gebaut werden.' }
} finally {
    Remove-Item -LiteralPath $versionSource -ErrorAction SilentlyContinue
}
Write-Host $launcher

Copy-Item -LiteralPath $launcher -Destination (Join-Path $PSScriptRoot 'TwinVis Runtime.exe') -Force
