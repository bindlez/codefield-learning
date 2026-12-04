param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f-]{36}$')][string]$Token,
  [Parameter(Mandatory=$true)][ValidateSet('move','place')][string]$Action,
  [int]$Dx = 0,
  [int]$Dy = 0,
  [int]$X = 0,
  [int]$Y = 0,
  [int]$Width = 0,
  [int]$Height = 0,
  [switch]$Borderless,
  [switch]$Topmost
)
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class CodefieldWindow {
  public delegate bool EnumProc(IntPtr hwnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc callback, IntPtr arg);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hwnd, StringBuilder text, int length);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hwnd);
  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")] public static extern IntPtr GetWindowLongPtr(IntPtr hwnd, int index);
  [DllImport("user32.dll", EntryPoint="SetWindowLongPtrW")] public static extern IntPtr SetWindowLongPtr(IntPtr hwnd, int index, IntPtr value);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x, int y, int cx, int cy, uint flags);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hwnd, out RECT rect);
  public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
$target = [IntPtr]::Zero
for ($attempt = 0; $attempt -lt 40 -and $target -eq [IntPtr]::Zero; $attempt++) {
  $found = [System.Collections.Generic.List[IntPtr]]::new()
  $callback = [CodefieldWindow+EnumProc]{
    param($hwnd, $arg)
    if ([CodefieldWindow]::IsWindowVisible($hwnd)) {
      $title = [System.Text.StringBuilder]::new(512)
      [void][CodefieldWindow]::GetWindowText($hwnd, $title, $title.Capacity)
      $text = $title.ToString()
      if ($text.Contains("Codefield second display $Token") -or $text.Contains("Codefield floating editor $Token")) { $found.Add($hwnd) }
    }
    return $true
  }
  [void][CodefieldWindow]::EnumWindows($callback, [IntPtr]::Zero)
  if ($found.Count -gt 0) { $target = $found[0] } else { Start-Sleep -Milliseconds 250 }
}
if ($target -eq [IntPtr]::Zero) { Write-Error 'Second display window was not found.'; exit 1 }

$styleIndex = -16
$frameStyle = 0x00CF0000
function Set-Frame {
  param([bool]$Framed)
  $style = [CodefieldWindow]::GetWindowLongPtr($target, $styleIndex).ToInt64()
  if ($Framed) { $style = $style -bor $frameStyle }
  else { $style = $style -band (-bnot $frameStyle) }
  [void][CodefieldWindow]::SetWindowLongPtr($target, $styleIndex, [IntPtr]::new($style))
}

if ($Action -eq 'place') {
  $rect = [CodefieldWindow+RECT]::new()
  if (-not [CodefieldWindow]::GetWindowRect($target, [ref]$rect)) { exit 1 }
  if ($Width -le 0) { $Width = $rect.Right - $rect.Left }
  if ($Height -le 0) { $Height = $rect.Bottom - $rect.Top }
  Set-Frame (-not $Borderless)
  # SWP_NOACTIVATE keeps focus where the reader put it. The z-order is always
  # updated so turning "Keep above" off really returns the window to normal.
  $flags = 0x0010 -bor 0x0020
  $after = if ($Topmost) { [IntPtr]::new(-1) } else { [IntPtr]::new(-2) }
  if (-not [CodefieldWindow]::SetWindowPos($target, $after, $X, $Y, $Width, $Height, $flags)) { exit 1 }
} else {
  $rect = [CodefieldWindow+RECT]::new()
  if (-not [CodefieldWindow]::GetWindowRect($target, [ref]$rect)) { exit 1 }
  if (-not [CodefieldWindow]::SetWindowPos($target, [IntPtr]::Zero, ($rect.Left + $Dx), ($rect.Top + $Dy), 0, 0, 0x0015)) { exit 1 }
}
