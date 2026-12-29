# Opens the generated workbook in Microsoft Excel, adds three charts, calculates every formula and saves the result.
param([string]$Base, [string]$Out, [string]$Layout, [string]$HtmlFile)
$ErrorActionPreference = 'Stop'
$l = Get-Content -Raw -Encoding UTF8 $Layout | ConvertFrom-Json
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
try {
  $wb = $xl.Workbooks.Open($Base); $ws = $wb.Worksheets.Item('Executive Dashboard'); $ws.Activate()
  function Rgb($hex) { $r = [Convert]::ToInt32($hex.Substring(0, 2), 16); $g = [Convert]::ToInt32($hex.Substring(2, 2), 16); $b = [Convert]::ToInt32($hex.Substring(4, 2), 16); $r + 256 * $g + 65536 * $b }
  function Add-Chart($type, $from, $to, $title, $alt, $cats, $series, $showGap, $labels = '0;;;') {
    $a = $ws.Range($from); $z = $ws.Range($to)
    $shape = $ws.Shapes.AddChart2(-1, $type, $a.Left, $a.Top, $z.Left + $z.Width - $a.Left, $z.Top + $z.Height - $a.Top)
    $shape.AlternativeText = $alt; $c = $shape.Chart
    while ($c.SeriesCollection().Count -gt 0) { $c.SeriesCollection(1).Delete() | Out-Null }
    $c.ChartArea.Format.TextFrame2.TextRange.Font.Name = 'Arial'   # first, because it resets the colours of all texts
    foreach ($s in $series) {
      $n = $c.SeriesCollection().NewSeries(); $n.Name = $s.name; $n.Values = $ws.Range($s.ref); $n.XValues = $ws.Range($cats)
      $n.Format.Fill.ForeColor.RGB = (Rgb $s.color); $n.Format.Line.Visible = -1; $n.Format.Line.ForeColor.RGB = (Rgb 'FFFFFF'); $n.Format.Line.Weight = 1
      if ($s.label) { $n.HasDataLabels = $true; $d = $n.DataLabels(); $d.NumberFormat = $labels; $t = $d.Format.TextFrame2.TextRange.Font; $t.Size = 9; $t.Bold = -1; $t.Fill.Visible = -1; $t.Fill.Solid(); $t.Fill.ForeColor.RGB = (Rgb $s.label) }
    }
    $c.HasTitle = $true; $c.ChartTitle.Text = $title; $t = $c.ChartTitle.Format.TextFrame2.TextRange.Font; $t.Size = 11; $t.Bold = -1; $t.Fill.ForeColor.RGB = (Rgb '17252F')
    $c.HasLegend = $true; $c.Legend.Position = -4107; $c.Legend.Font.Size = 9; $c.ChartGroups(1).GapWidth = $showGap
    $c.ChartArea.Format.Line.ForeColor.RGB = (Rgb 'D8E0E5'); $v = $c.Axes(2); $v.MajorGridlines.Format.Line.ForeColor.RGB = (Rgb 'E9EDF0'); $v.TickLabels.Font.Size = 8; $c.Axes(1).TickLabels.Font.Size = 9
    return $c
  }
  $r = $l.chartRow; $m1 = $l.modFirst; $m2 = $l.modLast; $ok = '1B78A6'; $bad = 'B5392E'; $stop = 'C98F1B'; $none = '9AA7B0'
  $c1 = Add-Chart 58 "A$r" "H$($r + 37)" 'Latest result by module (number of cases)' 'Stacked bars: passed, failed, blocked and not executed cases per module' "A${m1}:A$m2" @(
    @{ name = 'Passed'; ref = "C${m1}:C$m2"; color = $ok; label = 'FFFFFF' }, @{ name = 'Failed'; ref = "D${m1}:D$m2"; color = $bad; label = 'FFFFFF' }, @{ name = 'Blocked'; ref = "E${m1}:E$m2"; color = $stop; label = '17252F' }, @{ name = 'Not executed'; ref = "F${m1}:F$m2"; color = $none; label = '17252F' }) 45
  $c1.Axes(1).ReversePlotOrder = $true; $c1.Axes(2).TickLabelPosition = -4142
  $h1 = $l.histFirst; $h2 = $l.histLast
  $c2 = Add-Chart 52 "J$r" "O$($r + 18)" 'Execution history (number of records)' 'Stacked columns: passed, failed and blocked records per run' "A${h1}:A$h2" @(
    @{ name = 'Passed'; ref = "D${h1}:D$h2"; color = $ok; label = 'FFFFFF' }, @{ name = 'Failed'; ref = "E${h1}:E$h2"; color = $bad; label = 'FFFFFF' }, @{ name = 'Blocked'; ref = "F${h1}:F$h2"; color = $stop }) 60 '[<6]"";0'
  $c3 = Add-Chart 57 "J$($r + 20)" "O$($r + 37)" 'Defects by severity (all are closed)' 'Bars: genuine and controlled defects per severity' "J$($l.sevFirst):J$($l.sevLast)" @(
    @{ name = 'Genuine'; ref = "K$($l.sevFirst):K$($l.sevLast)"; color = '1B5E7B'; label = '17252F' }, @{ name = 'Controlled'; ref = "L$($l.sevFirst):L$($l.sevLast)"; color = '9A8CD0'; label = '17252F' }) 60
  $c3.Axes(1).ReversePlotOrder = $true; $c3.Axes(2).TickLabelPosition = -4142
  $xl.CalculateFull(); $errors = 0
  foreach ($s in $wb.Worksheets) { try { $e = $s.UsedRange.SpecialCells(-4123, 16); $errors += $e.Count; "ERROR cells in $($s.Name): $($e.Address())" } catch {} }
  $ws.Range('A1').Select() | Out-Null
  $wb.SaveAs($Out, 51)
  if ($HtmlFile) { $wb.SaveAs($HtmlFile, 44) }   # for a visual check without a printer
  foreach ($o in $ws.ChartObjects()) { "chart at top {0:N0}, left {1:N0}, {2:N0} x {3:N0}" -f $o.Top, $o.Left, $o.Width, $o.Height }
  "formula errors: $errors"
} finally { if ($wb) { $wb.Close($false) }; $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl); [GC]::Collect() }
