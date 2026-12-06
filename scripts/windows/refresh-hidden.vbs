' Runs scripts\deploy.mjs without a console window (used by the Windows scheduled task).
'   wscript.exe refresh-hidden.vbs [log file] [node.exe path]
' Output is appended to the log file (default C:\Temp\bynarical-programs-deploy.log).
' The exit code of deploy.mjs becomes the task's "Last Run Result".
Option Explicit
Dim fso, sh, root, logFile, node, logDir, cmd
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

' this file: <root>\scripts\windows\refresh-hidden.vbs
root = fso.GetParentFolderName(fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName)))
If WScript.Arguments.Count > 0 Then logFile = WScript.Arguments(0) Else logFile = "C:\Temp\bynarical-programs-deploy.log"
If WScript.Arguments.Count > 1 Then node = WScript.Arguments(1) Else node = "node"

logDir = fso.GetParentFolderName(logFile)
If Not fso.FolderExists(logDir) Then fso.CreateFolder logDir

cmd = "cmd.exe /c cd /d """ & root & """ && (echo ===== %DATE% %TIME% & """ & node & """ scripts\deploy.mjs) >> """ & logFile & """ 2>&1"
WScript.Quit sh.Run(cmd, 0, True)
