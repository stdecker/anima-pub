# scripts/ppt-test.ps1
# Checks that icons survive PowerPoint: inserts each one into a light and a dark slide, then saves the deck and a
# picture of each slide as PowerPoint drew it. Windows with PowerPoint only.
#
#   powershell -File scripts\ppt-test.ps1 -Ids kidney,podocyte,neutrophil
#   powershell -File scripts\ppt-test.ps1 -Ids kidney -Dir exports\icons -Out exports\ppt-test
#
# Build the icons first (node scripts/icons.mjs). Up to 39 icons fit on a slide.
param(
  [Parameter(Mandatory = $true)][string[]]$Ids,
  [string]$Dir = 'exports\icons',
  [string]$Out = 'exports\ppt-test'
)
$Ids = $Ids -split ',' | Where-Object { $_ }  # powershell -File passes a list as one string
$Dir = Resolve-Path $Dir
New-Item -ItemType Directory -Force $Out | Out-Null
$Out = Resolve-Path $Out
$ppt = New-Object -ComObject PowerPoint.Application
$deck = $ppt.Presentations.Add($false)
$deck.PageSetup.SlideWidth = 960; $deck.PageSetup.SlideHeight = 540
$missing = @()
$i = 0
foreach ($theme in 'light', 'dark') {
  $i++; $slide = $deck.Slides.Add($i, 12)
  $slide.FollowMasterBackground = 0
  $slide.Background.Fill.ForeColor.RGB = $(if ($theme -eq 'dark') { 0x221C17 } else { 0xFFFFFF })
  $k = 0
  foreach ($id in $Ids) {
    $file = Get-ChildItem (Join-Path $Dir $theme) -Recurse -Filter "$id.svg" | Select-Object -First 1
    if (-not $file) { if ($theme -eq 'light') { $missing += $id }; continue }
    # The first six large, the rest in rows of eleven.
    if ($k -lt 6) { $size = 150; $x = 10 + $k * 158; $y = 10 }
    else { $j = $k - 6; $size = 80; $x = 10 + ($j % 11) * 86; $y = 180 + [math]::Floor($j / 11) * 95 }
    $null = $slide.Shapes.AddPicture($file.FullName, 0, -1, $x, $y, $size, $size)
    $k++
  }
  $slide.Export((Join-Path $Out "$theme.png"), 'PNG', 1920, 1080)
}
$deck.SaveAs((Join-Path $Out 'ppt-test.pptx'))
$deck.Close(); $ppt.Quit()
if ($missing) { Write-Output "Not found: $($missing -join ', ')" }
Write-Output "Saved the deck and slide pictures in $Out"
