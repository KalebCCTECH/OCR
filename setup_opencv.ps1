# Download and extract OpenCV for Windows, and set environment variables for opencv4nodejs

$opencvUrl = "https://github.com/opencv/opencv/releases/download/4.11.0/opencv-4.11.0-windows.exe"
$opencvExe = "$env:TEMP\opencv-4.11.0-windows.exe"
$opencvDir = "C:\opencv"

Write-Host "Downloading OpenCV..."
Invoke-WebRequest -Uri $opencvUrl -OutFile $opencvExe

Write-Host "Running OpenCV installer..."
Start-Process -FilePath $opencvExe -ArgumentList "/S /D=$opencvDir" -Wait

# Set environment variables for the current session
$opencvBin = "C:\opencv\build\x64\vc16\bin"
[System.Environment]::SetEnvironmentVariable('PATH', $env:PATH + ";$opencvBin", [System.EnvironmentVariableTarget]::Machine)
[System.Environment]::SetEnvironmentVariable('OPENCV4NODEJS_DISABLE_AUTOBUILD', '1', [System.EnvironmentVariableTarget]::Machine)

Write-Host "OpenCV setup complete. Please restart your terminal or computer for changes to take effect." 