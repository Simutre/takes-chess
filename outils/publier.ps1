# Compile le jeu, enregistre les changements et met le site en ligne.
# Usage : powershell -File outils\publier.ps1 "ce qui a change"
param([Parameter(Mandatory)][string]$Message)
Set-Location (Split-Path $PSScriptRoot)
$g = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $g) { $g = (Get-ChildItem "$env:LOCALAPPDATA\GitHubDesktop\app-*\resources\app\git\cmd\git.exe" | Select-Object -Last 1).FullName }
npm.cmd run build
if ($LASTEXITCODE) { exit 1 }
& $g add -A
& $g commit -q -m $Message -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'
# la branche gh-pages contient seulement dist
$env:GIT_INDEX_FILE = Join-Path (Get-Location) '.git\index-pages'
Remove-Item $env:GIT_INDEX_FILE -ErrorAction SilentlyContinue
& $g --work-tree=dist add -A -f .
$arbre = & $g write-tree
Remove-Item Env:GIT_INDEX_FILE
$c = & $g commit-tree $arbre -p gh-pages -m $Message
& $g update-ref refs/heads/gh-pages $c
& $g push origin main gh-pages
exit $LASTEXITCODE
