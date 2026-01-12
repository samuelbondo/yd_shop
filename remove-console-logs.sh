#!/bin/bash

# Script to remove all console.log statements from the entire codebase
# This script will preserve functionality while cleaning up production code

echo "🧹 Removing all console.log statements from the codebase..."

# Find all TypeScript and JavaScript files and remove console.log statements
find src -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" | while read file; do
    echo "Processing: $file"
    
    # Remove console.log statements while preserving other console methods
    sed -i.bak '/console\.log(/d' "$file"
    
    # Remove console.warn statements (optional - keep for production warnings)
    # sed -i '/console\.warn(/d' "$file"
    
    # Remove console.error statements (keep these for error tracking)
    # sed -i '/console\.error(/d' "$file"
    
    # Remove backup files
    rm -f "$file.bak"
done

echo "✅ Console.log cleanup completed!"
echo "📝 Note: console.error and console.warn statements were preserved for debugging"

# Verify no console.log statements remain
echo "🔍 Checking for remaining console.log statements..."
if grep -r "console\.log" src/; then
    echo "⚠️  Some console.log statements still exist"
else
    echo "✅ All console.log statements have been removed"
fi