param([string]$SourcePath)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if(-not (Test-Path .runtime/python.exe)){
    $archive=Join-Path $env:TEMP 'twinvis-python-3.12.10.zip'
    Invoke-WebRequest 'https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-amd64.zip' -OutFile $archive
    if((Get-FileHash $archive).Hash -ne '4ACBED6DD1C744B0376E3B1CF57CE906F9DC9E95E68824584C8099A63025A3C3'){throw 'Hash mismatch'}
    Expand-Archive $archive .runtime
    Add-Content .runtime/python312._pth '..' -Encoding ascii
}
& (Join-Path $PSScriptRoot 'Build-Launcher.ps1')
if ($SourcePath) {
    & .runtime/python.exe -X utf8 import_tc.py $SourcePath
    if ($LASTEXITCODE) { throw 'Import failed' }
}
