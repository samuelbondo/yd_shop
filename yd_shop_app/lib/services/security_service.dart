import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:crypto/crypto.dart';
import 'dart:convert';

class SecurityService {
  static final SecurityService _instance = SecurityService._internal();
  factory SecurityService() => _instance;
  SecurityService._internal();

  final _supabase = Supabase.instance.client;

  // Input sanitization
  String sanitizeInput(String input) {
    return input
        .replaceAll(RegExp(r'<[^>]*>'), '') // Remove HTML tags
        .replaceAll(RegExp(r'[<>&"\'`]'), '') // Remove dangerous characters
        .trim();
  }

  // Validate user input
  ValidationResult validateUserInput({
    String? email,
    String? password,
    String? fullName,
    String? phone,
  }) {
    final errors = <String>[];

    if (email != null) {
      if (!RegExp(r'^[^@]+@[^@]+\.[^@]+').hasMatch(email)) {
        errors.add('Invalid email format');
      }
    }

    if (password != null) {
      if (password.length < 6) {
        errors.add('Password must be at least 6 characters');
      }
      if (!RegExp(r'^(?=.*[a-zA-Z])(?=.*\d)').hasMatch(password)) {
        errors.add('Password must contain letters and numbers');
      }
    }

    if (fullName != null) {
      if (fullName.trim().length < 2) {
        errors.add('Full name must be at least 2 characters');
      }
      if (RegExp(r'[<>&"\'`]').hasMatch(fullName)) {
        errors.add('Full name contains invalid characters');
      }
    }

    if (phone != null && phone.isNotEmpty) {
      if (!RegExp(r'^[+]?[0-9\s\-()]{10,}$').hasMatch(phone)) {
        errors.add('Invalid phone number format');
      }
    }

    return ValidationResult(
      isValid: errors.isEmpty,
      errors: errors,
    );
  }

  // Secure data transmission
  Future<Map<String, dynamic>> secureApiCall({
    required String endpoint,
    required Map<String, dynamic> data,
    String method = 'POST',
  }) async {
    try {
      // Add timestamp and hash for request integrity
      final timestamp = DateTime.now().millisecondsSinceEpoch.toString();
      final dataWithTimestamp = {
        ...data,
        'timestamp': timestamp,
      };

      // Create request hash
      final requestString = json.encode(dataWithTimestamp);
      final requestHash = sha256.convert(utf8.encode(requestString)).toString();
      
      dataWithTimestamp['request_hash'] = requestHash;

      // Make secure API call
      final response = await _supabase.functions.invoke(
        endpoint,
        body: dataWithTimestamp,
      );

      return response.data ?? {};
    } catch (e) {
      throw SecurityException('Secure API call failed: ${e.toString()}');
    }
  }

  // Rate limiting
  final Map<String, List<DateTime>> _rateLimitTracker = {};
  
  bool checkRateLimit(String userId, {int maxRequests = 10, Duration window = const Duration(minutes: 1)}) {
    final now = DateTime.now();
    final windowStart = now.subtract(window);
    
    // Clean old requests
    _rateLimitTracker[userId]?.removeWhere((time) => time.isBefore(windowStart));
    
    // Check current request count
    final currentRequests = _rateLimitTracker[userId]?.length ?? 0;
    
    if (currentRequests >= maxRequests) {
      return false; // Rate limit exceeded
    }
    
    // Add current request
    _rateLimitTracker[userId] ??= [];
    _rateLimitTracker[userId]!.add(now);
    
    return true;
  }

  // Session management
  Future<bool> validateSession() async {
    try {
      final session = _supabase.auth.currentSession;
      if (session == null) return false;

      // Check if session is expired
      final expiresAt = DateTime.fromMillisecondsSinceEpoch(session.expiresAt! * 1000);
      if (expiresAt.isBefore(DateTime.now())) {
        await _supabase.auth.signOut();
        return false;
      }

      // Validate session with server
      final response = await _supabase.functions.invoke('validate-session');
      return response.data?['valid'] == true;
    } catch (e) {
      return false;
    }
  }

  // Secure storage
  Future<void> secureStore(String key, String value) async {
    try {
      // In production, use flutter_secure_storage
      // For now, using basic encoding
      final encoded = base64.encode(utf8.encode(value));
      // Store encoded value
    } catch (e) {
      throw SecurityException('Failed to store data securely');
    }
  }

  Future<String?> secureRetrieve(String key) async {
    try {
      // Retrieve and decode value
      // In production, use flutter_secure_storage
      return null; // Placeholder
    } catch (e) {
      return null;
    }
  }

  // Log security events
  Future<void> logSecurityEvent({
    required String eventType,
    required String userId,
    Map<String, dynamic>? details,
  }) async {
    try {
      await _supabase.from('security_events').insert({
        'event_type': eventType,
        'user_id': userId,
        'details': details,
        'ip_address': await _getClientIP(),
        'user_agent': await _getUserAgent(),
        'timestamp': DateTime.now().toIso8601String(),
      });
    } catch (e) {
      if (kDebugMode) {
        print('Failed to log security event: $e');
      }
    }
  }

  Future<String> _getClientIP() async {
    // Get client IP address
    return '0.0.0.0'; // Placeholder
  }

  Future<String> _getUserAgent() async {
    // Get user agent string
    return 'YDShop-Android/1.0.0'; // Placeholder
  }
}

// Security audit checklist
class SecurityAudit {
  static Future<SecurityAuditReport> performAudit() async {
    final issues = <SecurityIssue>[];
    final warnings = <SecurityIssue>[];

    // Check 1: Authentication security
    if (!_checkAuthSecurity()) {
      issues.add(SecurityIssue(
        type: 'Authentication',
        severity: 'High',
        description: 'Weak authentication implementation',
        recommendation: 'Implement stronger password requirements',
      ));
    }

    // Check 2: Data encryption
    if (!_checkDataEncryption()) {
      warnings.add(SecurityIssue(
        type: 'Data Encryption',
        severity: 'Medium',
        description: 'Some data not encrypted at rest',
        recommendation: 'Encrypt sensitive user data',
      ));
    }

    // Check 3: API security
    if (!_checkApiSecurity()) {
      issues.add(SecurityIssue(
        type: 'API Security',
        severity: 'High',
        description: 'API endpoints not properly secured',
        recommendation: 'Implement proper API authentication',
      ));
    }

    // Check 4: Input validation
    if (!_checkInputValidation()) {
      warnings.add(SecurityIssue(
        type: 'Input Validation',
        severity: 'Medium',
        description: 'Input validation could be stronger',
        recommendation: 'Implement comprehensive input sanitization',
      ));
    }

    return SecurityAuditReport(
      isSecure: issues.isEmpty,
      criticalIssues: issues,
      warnings: warnings,
      timestamp: DateTime.now(),
    );
  }

  static bool _checkAuthSecurity() {
    // Check authentication implementation
    return true; // Placeholder - implement actual checks
  }

  static bool _checkDataEncryption() {
    // Check data encryption
    return true; // Placeholder - implement actual checks
  }

  static bool _checkApiSecurity() {
    // Check API security
    return true; // Placeholder - implement actual checks
  }

  static bool _checkInputValidation() {
    // Check input validation
    return true; // Placeholder - implement actual checks
  }
}

// Data models
class ValidationResult {
  final bool isValid;
  final List<String> errors;

  ValidationResult({
    required this.isValid,
    required this.errors,
  });
}

class SecurityException implements Exception {
  final String message;
  SecurityException(this.message);

  @override
  String toString() => 'SecurityException: $message';
}

class SecurityIssue {
  final String type;
  final String severity;
  final String description;
  final String recommendation;

  SecurityIssue({
    required this.type,
    required this.severity,
    required this.description,
    required this.recommendation,
  });
}

class SecurityAuditReport {
  final bool isSecure;
  final List<SecurityIssue> criticalIssues;
  final List<SecurityIssue> warnings;
  final DateTime timestamp;

  SecurityAuditReport({
    required this.isSecure,
    required this.criticalIssues,
    required this.warnings,
    required this.timestamp,
  });
}

// Security constants
class SecurityConstants {
  static const int maxLoginAttempts = 5;
  static const Duration loginLockoutDuration = Duration(minutes: 15);
  static const Duration sessionTimeout = Duration(hours: 24);
  static const int minPasswordLength = 6;
  static const int maxFileUploadSize = 5 * 1024 * 1024; // 5MB
  
  static const List<String> allowedImageTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ];
  
  static const List<String> blockedUserAgents = [
    'bot',
    'crawler',
    'spider',
  ];
}