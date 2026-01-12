# YD Shop Mobile App

Flutter mobile application for YD Shop - Rwanda's premier student marketplace.

## Setup Instructions

### 1. Prerequisites
- Flutter SDK (>=3.10.0)
- Dart SDK (>=3.0.0)
- Android Studio / VS Code with Flutter extensions

### 2. Installation

```bash
# Clone and navigate to the project
cd yd_shop_app

# Install dependencies
flutter pub get

# Configure Supabase
# Update lib/main.dart with your Supabase credentials:
# - YOUR_SUPABASE_URL
# - YOUR_SUPABASE_ANON_KEY
```

### 3. Supabase Configuration

Update `lib/main.dart` with your Supabase credentials from the web app:

```dart
await Supabase.initialize(
  url: 'https://your-project.supabase.co',
  anonKey: 'your-anon-key-here',
);
```

### 4. Run the App

```bash
# Run on connected device/emulator
flutter run

# Build for release
flutter build apk
```

## Project Structure

```
lib/
├── main.dart                 # App entry point
├── services/                 # Business logic services
│   ├── supabase_service.dart # Supabase client setup
│   ├── auth_service.dart     # Authentication service
│   └── product_service.dart  # Product operations
├── models/                   # Data models
│   ├── user_model.dart       # User data model
│   └── product_model.dart    # Product data model
├── screens/                  # UI screens
│   ├── auth/
│   │   └── auth_screen.dart  # Login/signup screen
│   └── customer/
│       └── home_screen.dart  # Product browsing screen
├── widgets/                  # Reusable UI components
│   └── product_card.dart     # Product display widget
└── utils/                    # Helper utilities
```

## Features Implemented

### ✅ Core Features
- User authentication (login/signup)
- Product browsing and search
- Product detail view
- Responsive UI design
- Image caching and optimization

### 🔄 Ready for Implementation
- Shopping cart functionality
- Order management
- Payment integration
- Push notifications
- Vendor dashboard
- Admin panel
- Rider interface

## Database Integration

The app connects to the same Supabase backend as the web application, ensuring:
- Shared user accounts
- Real-time data synchronization
- Consistent business logic
- Unified product catalog

## Next Steps

1. **Configure Supabase credentials** in `main.dart`
2. **Test authentication** with existing web app users
3. **Implement shopping cart** using existing cart services
4. **Add order management** screens
5. **Integrate push notifications**
6. **Add role-based dashboards** (vendor, admin, rider)

## Development Notes

- Uses Provider for state management
- Implements the same data models as web app
- Ready for production deployment
- Follows Flutter best practices
- Optimized for performance

## Support

For setup assistance or feature requests, refer to the main project documentation.