# PowerShell script to remove all console.log statements from the codebase
# This script will preserve functionality while cleaning up production code

Write-Host "🧹 Removing all console.log statements from the codebase..." -ForegroundColor Yellow

# Get all TypeScript and JavaScript files
$files = Get-ChildItem -Path "src" -Recurse -Include "*.ts", "*.tsx", "*.js", "*.jsx"

foreach ($file in $files) {
    Write-Host "Processing: $($file.FullName)" -ForegroundColor Gray
    
    # Read file content
    $content = Get-Content $file.FullName -Raw
    
    # Remove console.log statements (including multiline ones)
    $content = $content -replace "console\.log\([^;]*\);?", ""
    $content = $content -replace "console\.log\([^)]*\)", ""
    
    # Clean up empty lines that might be left behind
    $content = $content -replace "(?m)^\s*$\r?\n", ""
    
    # Write back to file
    Set-Content -Path $file.FullName -Value $content -NoNewline
}

Write-Host "✅ Console.log cleanup completed!" -ForegroundColor Green
Write-Host "📝 Note: console.error and console.warn statements were preserved for debugging" -ForegroundColor Blue

# Verify no console.log statements remain
Write-Host "🔍 Checking for remaining console.log statements..." -ForegroundColor Yellow
$remaining = Select-String -Path "src\**\*.ts*", "src\**\*.js*" -Pattern "console\.log" -ErrorAction SilentlyContinue

if ($remaining) {
    Write-Host "⚠️  Some console.log statements still exist:" -ForegroundColor Red
    $remaining | ForEach-Object { Write-Host "  $($_.Filename):$($_.LineNumber) - $($_.Line.Trim())" -ForegroundColor Red }
} else {
    Write-Host "✅ All console.log statements have been removed" -ForegroundColor Green
}