Write-Host "Cleaning up old processes to free up ports (ignoring errors if none exist)..."
Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue

Write-Host "Starting Backend Service..."
Start-Process powershell -ArgumentList "-NoExit -Command `"cd backend; npm run dev`""

Write-Host "Starting Frontend Service..."
Start-Process powershell -ArgumentList "-NoExit -Command `"cd frontend; npm run start`""

Write-Host "Project started successfully! Two new windows should have opened for the backend and frontend."
