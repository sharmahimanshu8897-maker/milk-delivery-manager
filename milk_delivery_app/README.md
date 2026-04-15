# Milk Delivery Manager - Flutter App

A mobile app for managing milk deliveries, converted from the Next.js web application.

## Features

- **Dashboard**: Today's milk sold, revenue, active customers, pending payments with 7-day chart
- **Customers**: Add, edit, delete customers with milk quantity and price settings
- **Deliveries**: Daily milk tracking with quantity override capability
- **Billing**: Monthly billing periods with invoice generation and payment tracking
- **Reports**: Daily, monthly, pending payments, and customer summary reports

## Tech Stack

- Flutter (Dart)
- SQLite (sqflite) for local database
- Provider for state management
- fl_chart for charts

## Prerequisites

1. Install Flutter SDK: https://docs.flutter.dev/get-started/install/windows
2. Add Flutter to your PATH
3. Run `flutter doctor` to verify installation

## Setup & Run

```bash
# Navigate to the Flutter project
cd milk_delivery_app

# Get dependencies
flutter pub get

# Run on connected device or emulator
flutter run
```

## Build APK

```bash
# Debug APK
flutter build apk --debug

# Release APK
flutter build apk --release
```

The APK will be at `build/app/outputs/flutter-apk/app-release.apk`

## Project Structure

```
lib/
├── main.dart              # App entry point
├── app.dart               # Main app widget with theme
├── models/                # Data models
│   ├── customer.dart
│   ├── invoice.dart
│   ├── payment.dart
│   ├── delivery_override.dart
│   └── billing_period.dart
├── database/
│   └── database_helper.dart  # SQLite operations
├── providers/             # State management
│   ├── customer_provider.dart
│   ├── dashboard_provider.dart
│   ├── delivery_provider.dart
│   └── billing_provider.dart
├── screens/               # UI screens
│   ├── dashboard_screen.dart
│   ├── customers_screen.dart
│   ├── deliveries_screen.dart
│   ├── billing_screen.dart
│   └── reports_screen.dart
├── widgets/               # Reusable widgets
│   ├── kpi_card.dart
│   ├── app_drawer.dart
│   └── customer_form.dart
└── utils/                 # Utilities
    ├── date_utils.dart
    └── billing_utils.dart
```

## Notes

- Data is stored locally on device using SQLite
- Works offline - no internet required
- Billing periods are monthly
- Customer deletion is soft-delete (historical data preserved)
