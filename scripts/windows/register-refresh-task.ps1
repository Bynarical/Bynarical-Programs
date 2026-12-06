# Registers (or removes) the daily Windows scheduled task that refreshes the published catalog.
#   powershell -ExecutionPolicy Bypass -File scripts\windows\register-refresh-task.ps1 [-At 09:00] [-Unregister]
# The task runs refresh-hidden.vbs (no console window) as the current user, only while logged on,
# so it uses this user's gh login and node. A run missed while the PC was off starts at the next logon.
# Log: C:\Temp\bynarical-programs-deploy.log
param(
  [string]$At = '09:00',
  [string]$TaskName = 'Bynarical-Programs catalog refresh',
  [switch]$Unregister
)
$ErrorActionPreference = 'Stop'

if ($Unregister) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  "Removed scheduled task '$TaskName'."
  return
}

$vbs = Join-Path $PSScriptRoot 'refresh-hidden.vbs'
if (-not (Test-Path $vbs)) { throw "Missing $vbs" }
$node = (Get-Command node -ErrorAction Stop).Source
$log = 'C:\Temp\bynarical-programs-deploy.log'

$action = New-ScheduledTaskAction -Execute "$env:WINDIR\System32\wscript.exe" -Argument ('"{0}" "{1}" "{2}"' -f $vbs, $log, $node)
$trigger = New-ScheduledTaskTrigger -Daily -At $At
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 15) -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
$task = New-ScheduledTask -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'Rebuilds the Bynarical program catalog from GitHub and publishes it to GitHub Pages (scripts/deploy.mjs).'
Register-ScheduledTask -TaskName $TaskName -InputObject $task -Force | Out-Null
"Registered '$TaskName': daily at $At, log $log"
