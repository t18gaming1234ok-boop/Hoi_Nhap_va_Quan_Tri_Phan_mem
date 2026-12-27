Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\thanh\.gemini\antigravity\brain\23c51dc4-3698-4fdd-8966-8dae3101d75e\.user_uploaded\media_1798284137861_b10b5df9.png"
$outDir = "d:\VAN_PHONG_AI_3D-STUDIO_GAME\public\brand"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$src = New-Object System.Drawing.Bitmap($srcPath)
$W = $src.Width
$H = $src.Height
Write-Host "Loaded source: ${W}x${H}"

# Sample 4 interior corners to estimate subtle background gradient
function Sample-Avg($bmp, $cx, $cy, $r) {
    $sr = 0.0; $sg = 0.0; $sb = 0.0; $n = 0
    for ($y = [Math]::Max(0, $cy - $r); $y -le [Math]::Min($bmp.Height - 1, $cy + $r); $y++) {
        for ($x = [Math]::Max(0, $cx - $r); $x -le [Math]::Min($bmp.Width - 1, $cx + $r); $x++) {
            $c = $bmp.GetPixel($x, $y)
            $sr += $c.R; $sg += $c.G; $sb += $c.B; $n++
        }
    }
    return @(($sr / $n), ($sg / $n), ($sb / $n))
}

$tl = Sample-Avg $src 10 10 4
$tr = Sample-Avg $src ($W - 14) 10 4
$bl = Sample-Avg $src 10 ($H - 10) 4
$br = Sample-Avg $src ($W - 14) ($H - 10) 4
Write-Host ("Corners TL=({0:F0},{1:F0},{2:F0}) TR=({3:F0},{4:F0},{5:F0}) BL=({6:F0},{7:F0},{8:F0}) BR=({9:F0},{10:F0},{11:F0})" -f $tl[0],$tl[1],$tl[2],$tr[0],$tr[1],$tr[2],$bl[0],$bl[1],$bl[2],$br[0],$br[1],$br[2])

# Create soft-matted RGBA master bitmap (skip rightmost 3px edge crop artifact)
$matted = New-Object System.Drawing.Bitmap($W, $H, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$rowInk = New-Object 'int[]' $H
$safeMaxX = $W - 4

for ($y = 0; $y -lt $H; $y++) {
    $ty = $y / [double]($H - 1)
    for ($x = 0; $x -lt $W; $x++) {
        if ($x -gt $safeMaxX -or $x -lt 2 -or $y -lt 2 -or $y -gt ($H - 3)) {
            $matted.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
            continue
        }
        $tx = $x / [double]($W - 1)
        # Bilinear local background
        $bgR = ($tl[0]*(1-$tx) + $tr[0]*$tx)*(1-$ty) + ($bl[0]*(1-$tx) + $br[0]*$tx)*$ty
        $bgG = ($tl[1]*(1-$tx) + $tr[1]*$tx)*(1-$ty) + ($bl[1]*(1-$tx) + $br[1]*$tx)*$ty
        $bgB = ($tl[2]*(1-$tx) + $tr[2]*$tx)*(1-$ty) + ($bl[2]*(1-$tx) + $br[2]*$tx)*$ty

        $c = $src.GetPixel($x, $y)
        $dr = $c.R - $bgR; $dg = $c.G - $bgG; $db = $c.B - $bgB
        $dist = [Math]::Sqrt($dr*$dr + $dg*$dg + $db*$db)
        $maxC = [Math]::Max($c.R, [Math]::Max($c.G, $c.B))
        $minC = [Math]::Min($c.R, [Math]::Min($c.G, $c.B))
        $chroma = $maxC - $minC
        $eff = [Math]::Max($dist, $chroma * 1.55)

        if ($eff -le 15.0) {
            $matted.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        } elseif ($eff -ge 46.0) {
            $matted.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(255, $c.R, $c.G, $c.B))
            $rowInk[$y]++
        } else {
            $t = ($eff - 15.0) / 31.0
            $a = $t * $t * (3.0 - 2.0 * $t)
            # Un-premultiply edge fringe from local background
            $ur = [Math]::Max(0, [Math]::Min(255, [int][Math]::Round(($c.R - $bgR * (1.0 - $a)) / $a)))
            $ug = [Math]::Max(0, [Math]::Min(255, [int][Math]::Round(($c.G - $bgG * (1.0 - $a)) / $a)))
            $ub = [Math]::Max(0, [Math]::Min(255, [int][Math]::Round(($c.B - $bgB * (1.0 - $a)) / $a)))
            $ai = [int][Math]::Round($a * 255.0)
            $matted.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($ai, $ur, $ug, $ub))
            if ($ai -gt 90) { $rowInk[$y]++ }
        }
    }
}

# Automatically detect horizontal ink bands (monogram, TT GROUP, tagline)
$bands = New-Object System.Collections.Generic.List[object]
$inBand = $false
$bStart = 0
for ($y = 0; $y -lt $H; $y++) {
    if ($rowInk[$y] -gt 2 -and -not $inBand) {
        $inBand = $true; $bStart = $y
    } elseif ($rowInk[$y] -le 2 -and $inBand) {
        if (($y - $bStart) -ge 6) {
            $bands.Add(@($bStart, ($y - 1)))
        }
        $inBand = $false
    }
}
if ($inBand -and ($H - $bStart) -ge 6) {
    $bands.Add(@($bStart, ($H - 1)))
}
Write-Host "Detected $($bands.Count) ink bands:"
foreach ($b in $bands) { Write-Host ("  y=[{0}..{1}] (h={2})" -f $b[0], $b[1], ($b[1]-$b[0]+1)) }

function Get-TightBounds($bmp, $yMin, $yMax) {
    $minX = $bmp.Width; $maxX = -1; $minY = $yMax + 1; $maxY = -1
    for ($y = $yMin; $y -le $yMax; $y++) {
        for ($x = 0; $x -lt $bmp.Width; $x++) {
            $a = $bmp.GetPixel($x, $y).A
            if ($a -gt 25) {
                if ($x -lt $minX) { $minX = $x }
                if ($x -gt $maxX) { $maxX = $x }
                if ($y -lt $minY) { $minY = $y }
                if ($y -gt $maxY) { $maxY = $y }
            }
        }
    }
    $pad = 2
    $minX = [Math]::Max(0, $minX - $pad)
    $minY = [Math]::Max(0, $minY - $pad)
    $maxX = [Math]::Min($bmp.Width - 1, $maxX + $pad)
    $maxY = [Math]::Min($bmp.Height - 1, $maxY + $pad)
    return New-Object System.Drawing.Rectangle($minX, $minY, ($maxX - $minX + 1), ($maxY - $minY + 1))
}

function Crop-Bitmap($bmp, $rect) {
    $out = New-Object System.Drawing.Bitmap($rect.Width, $rect.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($out)
    $g.Clear([System.Drawing.Color]::Transparent)
    $g.DrawImage($bmp, (New-Object System.Drawing.Rectangle(0, 0, $rect.Width, $rect.Height)), $rect, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()
    return $out
}

function New-Gfx($bmp) {
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    return $g
}

function Draw-Fit($g, $img, $destRect) {
    $scale = [Math]::Min($destRect.Width / [double]$img.Width, $destRect.Height / [double]$img.Height)
    $dw = $img.Width * $scale
    $dh = $img.Height * $scale
    $dx = $destRect.X + ($destRect.Width - $dw) * 0.5
    $dy = $destRect.Y + ($destRect.Height - $dh) * 0.5
    $g.DrawImage($img, [float]$dx, [float]$dy, [float]$dw, [float]$dh)
}

function Recolor-Alpha($bmp, $r, $gCol, $b) {
    $out = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    for ($y = 0; $y -lt $bmp.Height; $y++) {
        for ($x = 0; $x -lt $bmp.Width; $x++) {
            $a = $bmp.GetPixel($x, $y).A
            if ($a -gt 0) {
                $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($a, $r, $gCol, $b))
            }
        }
    }
    return $out
}

function Lift-NavyMonogram($bmp) {
    # Brighten the deep navy half for dark plaques while keeping gold rich and vibrant
    $out = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    for ($y = 0; $y -lt $bmp.Height; $y++) {
        for ($x = 0; $x -lt $bmp.Width; $x++) {
            $c = $bmp.GetPixel($x, $y)
            if ($c.A -eq 0) { continue }
            $isGold = ($c.R -gt ($c.B + 22)) -and ($c.G -gt $c.B)
            if ($isGold) {
                $nr = [Math]::Min(255, [int]($c.R * 1.08 + 10))
                $ng = [Math]::Min(255, [int]($c.G * 1.08 + 6))
                $nb = [Math]::Min(255, [int]($c.B * 1.02))
                $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($c.A, $nr, $ng, $nb))
            } else {
                # Lift dark navy into luminous metallic sapphire-blue
                $nr = [Math]::Min(255, [int]($c.R * 1.35 + 48))
                $ng = [Math]::Min(255, [int]($c.G * 1.35 + 88))
                $nb = [Math]::Min(255, [int]($c.B * 1.25 + 128))
                $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($c.A, $nr, $ng, $nb))
            }
        }
    }
    return $out
}

function Make-HaloSilhouettes($bmp, $radius, $hr, $hg, $hb, $maxAlpha) {
    $out = New-Object System.Drawing.Bitmap($bmp.Width, $bmp.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $w = $bmp.Width; $h = $bmp.Height
    $alphaGrid = New-Object 'double[,]' $w, $h
    for ($y = 0; $y -lt $h; $y++) {
        for ($x = 0; $x -lt $w; $x++) {
            $a = $bmp.GetPixel($x, $y).A / 255.0
            if ($a -lt 0.35) { continue }
            for ($dy = -$radius; $dy -le $radius; $dy++) {
                $ny = $y + $dy
                if ($ny -lt 0 -or $ny -ge $h) { continue }
                for ($dx = -$radius; $dx -le $radius; $dx++) {
                    $nx = $x + $dx
                    if ($nx -lt 0 -or $nx -ge $w) { continue }
                    $d = [Math]::Sqrt($dx*$dx + $dy*$dy)
                    if ($d -le $radius) {
                        $val = (1.0 - ($d / ($radius + 0.5))) * $a
                        if ($val -gt $alphaGrid[$nx, $ny]) { $alphaGrid[$nx, $ny] = $val }
                    }
                }
            }
        }
    }
    for ($y = 0; $y -lt $h; $y++) {
        for ($x = 0; $x -lt $w; $x++) {
            $v = $alphaGrid[$x, $y]
            if ($v -gt 0.02) {
                $out.SetPixel($x, $y, [System.Drawing.Color]::FromArgb([int]([Math]::Min(1.0, $v) * $maxAlpha), $hr, $hg, $hb))
            }
        }
    }
    return $out
}

# Extract the 3 sub-regions safely
$fullRect = Get-TightBounds $matted 0 ($H - 1)
$markBand = if ($bands.Count -ge 1) { $bands[0] } else { @(10, [int]($H * 0.65)) }
$titleBand = if ($bands.Count -ge 2) { $bands[1] } else { @([int]($H * 0.68), [int]($H * 0.85)) }
$tagBand = if ($bands.Count -ge 3) { $bands[2] } else { @([int]($H * 0.86), ($H - 5)) }

$markRect = Get-TightBounds $matted $markBand[0] $markBand[1]
$wordmarkRect = Get-TightBounds $matted $titleBand[0] $tagBand[1]
$titleOnlyRect = Get-TightBounds $matted $titleBand[0] $titleBand[1]
$tagOnlyRect = Get-TightBounds $matted $tagBand[0] $tagBand[1]

$fullCrop = Crop-Bitmap $matted $fullRect
$markCrop = Crop-Bitmap $matted $markRect
$wordmarkCrop = Crop-Bitmap $matted $wordmarkRect
$titleCrop = Crop-Bitmap $matted $titleOnlyRect
$tagCrop = Crop-Bitmap $matted $tagOnlyRect

# 1. tt-logo-full.png (512x512 transparent)
$bmp1 = New-Object System.Drawing.Bitmap(512, 512, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = New-Gfx $bmp1; $g.Clear([System.Drawing.Color]::Transparent)
Draw-Fit $g $fullCrop (New-Object System.Drawing.Rectangle(32, 32, 448, 448))
$g.Dispose()
$bmp1.Save((Join-Path $outDir "tt-logo-full.png"), [System.Drawing.Imaging.ImageFormat]::Png)

# 2. tt-logo-mark.png (512x512 transparent, crisp monogram only)
$bmp2 = New-Object System.Drawing.Bitmap(512, 512, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = New-Gfx $bmp2; $g.Clear([System.Drawing.Color]::Transparent)
Draw-Fit $g $markCrop (New-Object System.Drawing.Rectangle(34, 34, 444, 444))
$g.Dispose()
$bmp2.Save((Join-Path $outDir "tt-logo-mark.png"), [System.Drawing.Imaging.ImageFormat]::Png)

# 3. tt-logo-plaque-light.png (1024x1024 opaque frosted ivory + brushed gold inner frame)
$bmp3 = New-Object System.Drawing.Bitmap(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = New-Gfx $bmp3
$bgGrad3 = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point(1024, 1024)),
    [System.Drawing.Color]::FromArgb(255, 250, 249, 246),
    [System.Drawing.Color]::FromArgb(255, 238, 235, 228)
)
$g.FillRectangle($bgGrad3, 0, 0, 1024, 1024)
$goldPen3 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 201, 162, 75), 8)
$g.DrawRectangle($goldPen3, 38, 38, 948, 948)
$goldThin3 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, 201, 162, 75), 2)
$g.DrawRectangle($goldThin3, 56, 56, 912, 912)
Draw-Fit $g $fullCrop (New-Object System.Drawing.Rectangle(112, 112, 800, 800))
$goldPen3.Dispose(); $goldThin3.Dispose(); $bgGrad3.Dispose(); $g.Dispose()
$bmp3.Save((Join-Path $outDir "tt-logo-plaque-light.png"), [System.Drawing.Imaging.ImageFormat]::Png)

# 4. tt-logo-plaque-dark.png (1024x1024 opaque obsidian-navy + gold border + bright lifted monogram + white/gold typography)
$bmp4 = New-Object System.Drawing.Bitmap(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = New-Gfx $bmp4
$bgGrad4 = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point(1024, 1024)),
    [System.Drawing.Color]::FromArgb(255, 16, 33, 59),
    [System.Drawing.Color]::FromArgb(255, 7, 15, 28)
)
$g.FillRectangle($bgGrad4, 0, 0, 1024, 1024)
# Subtle center glow behind monogram
$glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath.AddEllipse(160, 70, 704, 620)
$glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
$glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(52, 110, 162, 224)
$glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 11, 23, 41))
$g.FillPath($glowBrush, $glowPath)

$goldPen4 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 218, 178, 92), 10)
$g.DrawRectangle($goldPen4, 38, 38, 948, 948)
$goldThin4 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(135, 218, 178, 92), 2.5)
$g.DrawRectangle($goldThin4, 58, 58, 908, 908)

$markLift = Lift-NavyMonogram $markCrop
$markHalo = Make-HaloSilhouettes $markCrop 2 185 215 245 140
Draw-Fit $g $markHalo (New-Object System.Drawing.Rectangle(222, 108, 580, 520))
Draw-Fit $g $markLift (New-Object System.Drawing.Rectangle(222, 108, 580, 520))

$titleWhite = Recolor-Alpha $titleCrop 248 250 252
$tagGold = Recolor-Alpha $tagCrop 238 208 140
Draw-Fit $g $titleWhite (New-Object System.Drawing.Rectangle(110, 668, 804, 152))
Draw-Fit $g $tagGold (New-Object System.Drawing.Rectangle(136, 822, 752, 76))

$goldPen4.Dispose(); $goldThin4.Dispose(); $bgGrad4.Dispose(); $glowBrush.Dispose(); $glowPath.Dispose(); $g.Dispose()
$bmp4.Save((Join-Path $outDir "tt-logo-plaque-dark.png"), [System.Drawing.Imaging.ImageFormat]::Png)

# 5. tt-logo-banner-light.png (1536x384 wide 4:1 architectural signboard for tower crown & gatehouse)
$bmp5 = New-Object System.Drawing.Bitmap(1536, 384, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = New-Gfx $bmp5
$bgGrad5 = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point(0, 384)),
    [System.Drawing.Color]::FromArgb(255, 252, 253, 255),
    [System.Drawing.Color]::FromArgb(255, 239, 243, 248)
)
$g.FillRectangle($bgGrad5, 0, 0, 1536, 384)
# Top & bottom brushed-gold rails
$railBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 206, 165, 72))
$g.FillRectangle($railBrush, 0, 0, 1536, 14)
$g.FillRectangle($railBrush, 0, 370, 1536, 14)
# Subtle vertical gold divider between monogram and wordmark
$divPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(145, 201, 162, 75), 3)
$g.DrawLine($divPen, 396, 64, 396, 320)

Draw-Fit $g $markCrop (New-Object System.Drawing.Rectangle(56, 38, 306, 308))
Draw-Fit $g $titleCrop (New-Object System.Drawing.Rectangle(442, 62, 1020, 182))
Draw-Fit $g $tagCrop (New-Object System.Drawing.Rectangle(452, 252, 996, 72))

$railBrush.Dispose(); $divPen.Dispose(); $bgGrad5.Dispose(); $g.Dispose()
$bmp5.Save((Join-Path $outDir "tt-logo-banner-light.png"), [System.Drawing.Imaging.ImageFormat]::Png)

# Cleanup
foreach ($b in @($src,$matted,$fullCrop,$markCrop,$wordmarkCrop,$titleCrop,$tagCrop,$bmp1,$bmp2,$bmp3,$bmp4,$bmp5,$markLift,$markHalo,$titleWhite,$tagGold)) {
    if ($b -ne $null) { $b.Dispose() }
}

Get-ChildItem $outDir | Select-Object Name, Length
