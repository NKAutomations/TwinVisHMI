$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) {
    throw 'Der C#-Compiler von .NET Framework fehlt.'
}
$launcher = Join-Path $PSScriptRoot 'TwinVis Studio.exe'
$source = Join-Path $PSScriptRoot 'TwinVisLauncher.cs'
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /reference:System.Windows.Forms.dll "/out:$launcher" $source
if ($LASTEXITCODE -ne 0) { throw 'TwinVis Studio.exe konnte nicht gebaut werden.' }
Write-Host $launcher
