Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class U { [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h,int m,IntPtr w,IntPtr l);
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r); public struct R{public int L,T,Rr,B;} }
"@
function Sale($n,$b){ $m=New-Object IO.MemoryStream; $b.Save($m,[Drawing.Imaging.ImageFormat]::Png); Write-Output "::notice title=$n::$([Convert]::ToBase64String($m.ToArray()))" }
$env:DIALY_DATOS="$env:RUNNER_TEMP\d"
Start-Process dist\win-unpacked\Dialy.exe
Start-Sleep 12
$h=(Get-Process Dialy | ? { $_.MainWindowHandle -ne 0 } | select -First 1).MainWindowHandle
[U]::SetForegroundWindow($h) | Out-Null
foreach($i in 0,1){ $ic=[U]::SendMessage($h,0x7F,[IntPtr]$i,[IntPtr]0); if($ic -ne 0){ Sale "icono$i" ([Drawing.Icon]::FromHandle($ic).ToBitmap()) } else { "::notice title=icono$i::nada" } }
$r=New-Object U+R; [U]::GetWindowRect($h,[ref]$r) | Out-Null
$b=New-Object Drawing.Bitmap 90,34; [Drawing.Graphics]::FromImage($b).CopyFromScreen($r.L,$r.T,0,0,$b.Size); Sale "titulo" $b
$b=New-Object Drawing.Bitmap 40,40; $e=[Drawing.Icon]::ExtractAssociatedIcon("$pwd\dist\win-unpacked\Dialy.exe"); Sale "exe" $e.ToBitmap()
Stop-Process -Name Dialy -Force
