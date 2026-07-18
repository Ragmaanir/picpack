param(
  [switch]$SkipRuntimeStage
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSCommandPath
$frontend = Join-Path $root "frontend"
$webviewLib = Join-Path $root "lib\webview"
$nativeLibRoot = Join-Path $root "lib\native"
$bin = Join-Path $root "bin"

function Invoke-Checked {
  param(
    [Parameter(Mandatory = $true)]
    [scriptblock]$Command,

    [Parameter(Mandatory = $true)]
    [string]$FailureMessage
  )

  & $Command

  if ($LASTEXITCODE -ne 0) {
    throw $FailureMessage
  }
}

function Require-Path {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path,

    [Parameter(Mandatory = $true)]
    [string]$Message
  )

  if (-not (Test-Path -LiteralPath $Path)) {
    throw $Message
  }
}

function Find-FirstFile {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path,

    [Parameter(Mandatory = $true)]
    [string]$Filter
  )

  Get-ChildItem -LiteralPath $Path -Recurse -File -Filter $Filter -ErrorAction SilentlyContinue |
    Select-Object -First 1
}

function Find-FirstDirectory {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path,

    [Parameter(Mandatory = $true)]
    [string]$Filter
  )

  Get-ChildItem -LiteralPath $Path -Recurse -Directory -Filter $Filter -ErrorAction SilentlyContinue |
    Select-Object -First 1
}

Push-Location $root
try {
  Write-Host "==> Building frontend"
  Push-Location $frontend
  try {
    Invoke-Checked -Command { pnpm run build } -FailureMessage "Frontend build failed."
  } finally {
    Pop-Location
  }

  Require-Path `
    -Path (Join-Path $webviewLib "webview.lib") `
    -Message "Missing webview.lib. Run shards install and make sure naqvis/webview has prepared its Windows library files."

  Require-Path `
    -Path $nativeLibRoot `
    -Message "Missing libvips native bundle under lib\native. Add the libvips Windows dev bundle before building the shard."

  $vipsImport = Find-FirstFile -Path $nativeLibRoot -Filter "vips.lib"
  if ($null -eq $vipsImport) {
    $libvipsImport = Find-FirstFile -Path $nativeLibRoot -Filter "libvips.lib"

    if ($null -eq $libvipsImport) {
      throw "Missing vips.lib/libvips.lib under lib\native. Add the libvips Windows dev bundle before building the shard."
    }

    $vipsImportPath = Join-Path $libvipsImport.DirectoryName "vips.lib"
    Copy-Item -LiteralPath $libvipsImport.FullName -Destination $vipsImportPath -Force
    $vipsImport = Get-Item -LiteralPath $vipsImportPath
  }

  $vipsLibDir = $vipsImport.DirectoryName
  $vipsBinDir = Find-FirstDirectory -Path $nativeLibRoot -Filter "bin"

  Require-Path `
    -Path (Join-Path $vipsBinDir.FullName "libvips-42.dll") `
    -Message "Missing libvips runtime DLLs under lib\native. Add the libvips Windows dev bundle before building the shard."

  Write-Host "==> Building shard"
  $oldCrystalCacheDir = $env:CRYSTAL_CACHE_DIR
  $oldLib = $env:LIB
  try {
    $env:CRYSTAL_CACHE_DIR = Join-Path $root ".crystal-cache"
    $env:LIB = "$webviewLib;$vipsLibDir;$oldLib"
    Invoke-Checked -Command { shards build picpack } -FailureMessage "Shard build failed."
  } finally {
    $env:CRYSTAL_CACHE_DIR = $oldCrystalCacheDir
    $env:LIB = $oldLib
  }

  if (-not $SkipRuntimeStage) {
    Write-Host "==> Staging runtime DLLs"
    New-Item -ItemType Directory -Force -Path $bin | Out-Null
    Copy-Item -LiteralPath (Join-Path $webviewLib "webview.dll") -Destination $bin -Force
    Copy-Item -Path (Join-Path $vipsBinDir.FullName "*.dll") -Destination $bin -Force

    $vipsModules = Get-ChildItem -LiteralPath $vipsBinDir.FullName -Directory -Filter "vips-modules-*" -ErrorAction SilentlyContinue |
      Select-Object -First 1

    if ($null -ne $vipsModules) {
      Copy-Item -LiteralPath $vipsModules.FullName -Destination $bin -Recurse -Force
    }
  }
} finally {
  Pop-Location
}
