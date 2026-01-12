# YD Shop Flutter App - Logo and Icon Setup

## Required Files to Copy

Copy the following files from the web project to Flutter app:

### 1. App Logo
**Source:** `public/logo.jpeg`
**Destination:** `yd_shop_app/assets/images/logo.jpeg`

### 2. App Icon (Favicon)
**Source:** `public/favicon-32x32.png` 
**Destination:** `yd_shop_app/assets/images/app_icon.png`

### 3. Alternative Icons (Optional)
- `public/android-chrome-192x192.png` → `yd_shop_app/assets/images/icon-192.png`
- `public/android-chrome-512x512.png` → `yd_shop_app/assets/images/icon-512.png`

## Directory Structure
```
yd_shop_app/
├── assets/
│   └── images/
│       ├── logo.jpeg          # Main app logo
│       ├── app_icon.png       # App icon (32x32)
│       ├── icon-192.png       # Optional larger icon
│       └── icon-512.png       # Optional largest icon
└── pubspec.yaml               # Already updated to reference these assets
```

## Usage in Flutter Code

### Logo Usage
```dart
Image.asset('assets/images/logo.jpeg', height: 40)
```

### App Icon Usage  
```dart
Image.asset('assets/images/app_icon.png', width: 24, height: 24)
```

## Next Steps
1. Create the `assets/images/` directory in `yd_shop_app/`
2. Copy the logo and icon files as specified above
3. Run `flutter pub get` to refresh assets
4. The logo and icons will be available throughout the app

The pubspec.yaml has already been updated to include these asset references.