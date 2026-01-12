# Flutter Syntax Fixes Guide

## Common Flutter Compilation Errors and Solutions

### 1. String Escaping Issues

**Problem:** String starting with ' must end with '
```dart
// ❌ Wrong
'Rwanda\'s Student Marketplace'

// ✅ Correct - Use double quotes
"Rwanda's Student Marketplace"

// ✅ Or escape properly
'Rwanda\'s Student Marketplace'
```

### 2. Spread Operator Issues

**Problem:** Expected an identifier, but got '..'
```dart
// ❌ Wrong - Missing proper syntax
if (_mode != 'forgot-password') ..[
  Widget1(),
  Widget2(),
]

// ✅ Correct - Use proper spread operator
if (_mode != 'forgot-password') ...[
  Widget1(),
  Widget2(),
],

// ✅ Alternative - Use conditional widgets
if (_mode != 'forgot-password')
  Widget1(),
if (_mode != 'forgot-password')
  Widget2(),
```

### 3. Type Casting Issues

**Problem:** The getter 'isEmpty' isn't defined for the type 'Object'
```dart
// ❌ Wrong
Map<String, Object> _formData = {};
if (_formData['email']!.isEmpty) // Error

// ✅ Correct - Use proper typing
Map<String, String> _formData = {};
if (_formData['email']?.isEmpty ?? true) // Safe check

// ✅ Or cast explicitly
if ((_formData['email'] as String?)?.isEmpty ?? true)
```

### 4. Widget Constructor Issues

**Problem:** Too many positional arguments
```dart
// ❌ Wrong
Text(
  'Rwanda\'s Student Marketplace',
  style: TextStyle(fontSize: 16),
)

// ✅ Correct - Fix string escaping
Text(
  "Rwanda's Student Marketplace",
  style: TextStyle(fontSize: 16),
)
```

### 5. Conditional Widget Rendering

**Problem:** Expected ',' before this
```dart
// ❌ Wrong
Column(
  children: [
    if (condition) ..[
      Widget1(),
      Widget2(),
    ] else ..[
      Widget3(),
    ]
  ],
)

// ✅ Correct
Column(
  children: [
    if (condition) ...[
      Widget1(),
      Widget2(),
    ] else ...[
      Widget3(),
    ],
  ],
)

// ✅ Alternative - Cleaner approach
Column(
  children: [
    ...condition ? [
      Widget1(),
      Widget2(),
    ] : [
      Widget3(),
    ],
  ],
)
```

## Quick Fixes

1. **Replace all single quotes containing apostrophes with double quotes**
2. **Ensure spread operators have proper syntax: `...[` not `..`**
3. **Use null-safe operators: `?.` and `??`**
4. **Properly type your variables and maps**
5. **Use const constructors where possible**

## Running Flutter Commands

```bash
# Clean project
flutter clean

# Get dependencies
flutter pub get

# Analyze code
flutter analyze

# Run app
flutter run
```

## Common Flutter Linting Fixes

```dart
// Use const constructors
const Text('Hello') // instead of Text('Hello')

// Use super parameters
class MyWidget extends StatelessWidget {
  const MyWidget({super.key}); // instead of MyWidget({Key? key}) : super(key: key);
}

// Prefer final for variables that don't change
final String name = 'John'; // instead of String name = 'John';
```