param(
  [string]$SourcePath = $null
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing

$appRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$resRoot = Join-Path $appRoot 'android\app\src\main\res'

if (-not $SourcePath) {
  $SourcePath = Join-Path $appRoot 'assets\icons\app_logo.png'
}

if (-not (Test-Path $SourcePath)) {
  throw "Source icon not found: $SourcePath`nSave your logo image as: $($appRoot.Path)\assets\icons\app_logo.png"
}

function New-SquareBitmap {
  param(
    [Parameter(Mandatory = $true)] [System.Drawing.Image]$Image,
    [Parameter(Mandatory = $true)] [int]$Size
  )

  $bmp = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)

  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

  # Center-crop to a square then scale to the destination size.
  $srcW = $Image.Width
  $srcH = $Image.Height
  $side = [Math]::Min($srcW, $srcH)
  $srcX = [int](($srcW - $side) / 2)
  $srcY = [int](($srcH - $side) / 2)

  $destRect = New-Object System.Drawing.Rectangle 0, 0, $Size, $Size
  $srcRect = New-Object System.Drawing.Rectangle $srcX, $srcY, $side, $side

  $g.DrawImage($Image, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()

  return $bmp
}

function Write-PngViaTemp {
  param(
    [Parameter(Mandatory = $true)] [System.Drawing.Bitmap]$Bitmap,
    [Parameter(Mandatory = $true)] [string]$DestPath
  )

  $tmp = Join-Path $env:TEMP ("ic_launcher_{0}.png" -f ([System.Guid]::NewGuid().ToString('N')))

  # Saving directly into some folders (e.g. XAMPP htdocs) can fail with a GDI+ generic error.
  # Workaround: save to TEMP, then copy into place.
  $Bitmap.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png)

  $destDir = Split-Path -Parent $DestPath
  if (-not (Test-Path $destDir)) {
    New-Item -ItemType Directory -Force -Path $destDir | Out-Null
  }

  Copy-Item -Force $tmp $DestPath
  Remove-Item -Force $tmp
  $Bitmap.Dispose()
}

$targets = @{
  'mipmap-mdpi'  = 48
  'mipmap-hdpi'  = 72
  'mipmap-xhdpi' = 96
  'mipmap-xxhdpi' = 144
  'mipmap-xxxhdpi' = 192
}

$src = [System.Drawing.Image]::FromFile((Resolve-Path $SourcePath).Path)

try {
  foreach ($folder in $targets.Keys) {
    $size = $targets[$folder]
    $bmp = New-SquareBitmap -Image $src -Size $size
    $dest = Join-Path $resRoot ("$folder\ic_launcher.png")
    Write-PngViaTemp -Bitmap $bmp -DestPath $dest
    Write-Host ("Updated {0} -> {1}x{1}" -f $folder, $size)
  }
}
finally {
  $src.Dispose()
}

Write-Host 'Done. Rebuild your APK to see the new launcher icon.'
