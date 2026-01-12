import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../services/auth_service.dart';
import '../screens/auth/auth_screen.dart';
import '../screens/customer/customer_dashboard.dart';
import '../screens/vendor/vendor_dashboard.dart';
import '../screens/rider/rider_dashboard_screen.dart';
import '../screens/admin/admin_dashboard.dart';

class AppRouter extends StatelessWidget {
  const AppRouter({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer<AuthService>(
      builder: (context, authService, child) {
        if (authService.isLoading) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }

        if (authService.user == null) {
          return const AuthScreen();
        }

        // Route based on user role - exactly like web app
        switch (authService.user!.role) {
          case 'customer':
            return CustomerDashboard(onNavigate: _handleNavigation);
          case 'vendor':
            return VendorDashboard(onNavigate: _handleNavigation);
          case 'rider':
            return RiderDashboardScreen(onNavigate: _handleNavigation);
          case 'admin':
            return AdminDashboard(onNavigate: _handleNavigation);
          default:
            return const AuthScreen();
        }
      },
    );
  }

  void _handleNavigation(String route) {
    // Handle navigation between screens
    print('Navigate to: $route');
  }
}