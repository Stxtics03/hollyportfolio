# Rebuilds the pixelated album covers in `public/albums/`.
#
# Each original in `assets/albums/` is centre-cropped to square, downsampled to
# a small square, and run through the same 8x8 ordered (Bayer) kernel the site
# uses in `src/lib/dither.ts`, quantised to a few levels per channel. The output
# is deliberately tiny — the marquee scales it back up with
# `image-rendering: pixelated`, so the pixels are the point.
#
#   powershell -File scripts/dither-covers.ps1 -Size 80 -Levels 8
#
# Lower `Levels` for a harsher, more banded dither; lower `Size` for a coarser
# grid. `Guard` is the luminance band at each end of the range where the dither
# fades out: without it, near-black backgrounds pick up coloured speckle, since
# the kernel keeps shoving channels over a quantisation edge in tones the eye
# reads as flat. Originals are never modified.
param(
  [int]$Size = 80,
  [int]$Levels = 8,
  [double]$Guard = 40,
  [string]$OutDir = ''
)

Add-Type -AssemblyName System.Drawing

$bayer = @(
  @(0, 32, 8, 40, 2, 34, 10, 42),
  @(48, 16, 56, 24, 50, 18, 58, 26),
  @(12, 44, 4, 36, 14, 46, 6, 38),
  @(60, 28, 52, 20, 62, 30, 54, 22),
  @(3, 35, 11, 43, 1, 33, 9, 41),
  @(51, 19, 59, 27, 49, 17, 57, 25),
  @(15, 47, 7, 39, 13, 45, 5, 37),
  @(63, 31, 55, 23, 61, 29, 53, 21)
)

$root = Split-Path -Parent $PSScriptRoot
$srcDir = Join-Path $root 'assets\albums'
$outDir = if ($OutDir) { $OutDir } else { Join-Path $root 'public\albums' }

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$step = 255.0 / ($Levels - 1)

Get-ChildItem $srcDir -File | ForEach-Object {
  $img = [System.Drawing.Image]::FromFile($_.FullName)
  $side = [Math]::Min($img.Width, $img.Height)
  $sx = [int](($img.Width - $side) / 2)
  $sy = [int](($img.Height - $side) / 2)

  $small = New-Object System.Drawing.Bitmap $Size, $Size
  $g = [System.Drawing.Graphics]::FromImage($small)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $g.DrawImage($img,
    (New-Object System.Drawing.Rectangle 0, 0, $Size, $Size),
    (New-Object System.Drawing.Rectangle $sx, $sy, $side, $side),
    'Pixel')
  $g.Dispose()
  $img.Dispose()

  $out = New-Object System.Drawing.Bitmap $Size, $Size
  for ($y = 0; $y -lt $Size; $y++) {
    for ($x = 0; $x -lt $Size; $x++) {
      $p = $small.GetPixel($x, $y)
      # Threshold in -0.5..0.5, scaled by one quantisation step: this is what
      # turns banding into the kernel's crosshatch instead of flat plateaus.
      $t = ((($bayer[$y % 8][$x % 8] + 0.5) / 64.0) - 0.5) * $step
      # ...damped towards both ends of the range, where a flat tone is what the
      # eye expects and any dither reads as dirt rather than as texture.
      $luma = 0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B
      $t = $t * [Math]::Min([Math]::Min($luma, 255 - $luma) / $Guard, 1.0)
      $ch = @($p.R, $p.G, $p.B) | ForEach-Object {
        $v = [Math]::Round((([double]$_ + $t) / $step)) * $step
        [byte][Math]::Max(0, [Math]::Min(255, $v))
      }
      $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $ch[0], $ch[1], $ch[2]))
    }
  }

  $dst = Join-Path $outDir ($_.BaseName + '.png')
  $out.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose()
  $small.Dispose()
  Write-Output "$($_.BaseName) -> $((Get-Item $dst).Length) bytes"
}
