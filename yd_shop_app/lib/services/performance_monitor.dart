import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'dart:async';
import 'dart:io';

class PerformanceMonitor {
  static final PerformanceMonitor _instance = PerformanceMonitor._internal();
  factory PerformanceMonitor() => _instance;
  PerformanceMonitor._internal();

  final Map<String, DateTime> _startTimes = {};
  final Map<String, Duration> _durations = {};
  final List<PerformanceMetric> _metrics = [];
  Timer? _memoryTimer;

  // Start monitoring
  void initialize() {
    if (kDebugMode) {
      _startMemoryMonitoring();
      _logSystemInfo();
    }
  }

  // Track operation duration
  void startTimer(String operation) {
    _startTimes[operation] = DateTime.now();
  }

  void endTimer(String operation) {
    final startTime = _startTimes[operation];
    if (startTime != null) {
      final duration = DateTime.now().difference(startTime);
      _durations[operation] = duration;
      
      _metrics.add(PerformanceMetric(
        operation: operation,
        duration: duration,
        timestamp: DateTime.now(),
      ));

      if (kDebugMode) {
        print('⏱️ $operation took ${duration.inMilliseconds}ms');
      }

      // Alert for slow operations
      if (duration.inMilliseconds > 1000) {
        _logSlowOperation(operation, duration);
      }

      _startTimes.remove(operation);
    }
  }

  // Monitor memory usage
  void _startMemoryMonitoring() {
    _memoryTimer = Timer.periodic(const Duration(seconds: 30), (timer) {
      _checkMemoryUsage();
    });
  }

  Future<void> _checkMemoryUsage() async {
    try {
      // This is a simplified memory check
      // In production, you might want to use more sophisticated monitoring
      final info = await Process.run('free', ['-m']);
      if (kDebugMode) {
        print('📊 Memory check completed');
      }
    } catch (e) {
      // Memory monitoring not available on this platform
    }
  }

  void _logSystemInfo() {
    if (kDebugMode) {
      print('📱 Platform: ${Platform.operatingSystem}');
      print('🔧 Debug mode: $kDebugMode');
    }
  }

  void _logSlowOperation(String operation, Duration duration) {
    if (kDebugMode) {
      print('🐌 SLOW OPERATION: $operation took ${duration.inMilliseconds}ms');
    }
  }

  // Get performance summary
  PerformanceSummary getSummary() {
    final totalOperations = _metrics.length;
    final averageDuration = totalOperations > 0
        ? _metrics.fold<int>(0, (sum, m) => sum + m.duration.inMilliseconds) / totalOperations
        : 0.0;

    final slowOperations = _metrics.where((m) => m.duration.inMilliseconds > 1000).length;

    return PerformanceSummary(
      totalOperations: totalOperations,
      averageDuration: averageDuration,
      slowOperations: slowOperations,
      metrics: List.from(_metrics),
    );
  }

  // Clear metrics
  void clearMetrics() {
    _metrics.clear();
    _durations.clear();
  }

  // Dispose resources
  void dispose() {
    _memoryTimer?.cancel();
    clearMetrics();
  }
}

// Error tracking service
class ErrorTracker {
  static final ErrorTracker _instance = ErrorTracker._internal();
  factory ErrorTracker() => _instance;
  ErrorTracker._internal();

  final List<AppError> _errors = [];

  void trackError(dynamic error, StackTrace? stackTrace, {
    String? context,
    Map<String, dynamic>? additionalData,
  }) {
    final appError = AppError(
      error: error.toString(),
      stackTrace: stackTrace?.toString(),
      context: context,
      additionalData: additionalData,
      timestamp: DateTime.now(),
    );

    _errors.add(appError);

    if (kDebugMode) {
      print('❌ ERROR: ${error.toString()}');
      if (context != null) {
        print('📍 Context: $context');
      }
      if (stackTrace != null) {
        print('📚 Stack trace: ${stackTrace.toString()}');
      }
    }

    // In production, you might want to send this to a crash reporting service
    _reportToCrashlytics(appError);
  }

  void _reportToCrashlytics(AppError error) {
    // Implement crash reporting service integration here
    // e.g., Firebase Crashlytics, Sentry, etc.
  }

  List<AppError> getErrors() => List.from(_errors);

  void clearErrors() => _errors.clear();
}

// App quality checker
class QualityChecker {
  static final QualityChecker _instance = QualityChecker._internal();
  factory QualityChecker() => _instance;
  QualityChecker._internal();

  // Check app health
  Future<AppHealthReport> checkAppHealth() async {
    final issues = <String>[];
    final warnings = <String>[];

    // Check performance
    final performanceSummary = PerformanceMonitor().getSummary();
    if (performanceSummary.slowOperations > 5) {
      issues.add('High number of slow operations detected');
    }
    if (performanceSummary.averageDuration > 500) {
      warnings.add('Average operation duration is high');
    }

    // Check errors
    final errors = ErrorTracker().getErrors();
    if (errors.length > 10) {
      issues.add('High error count detected');
    }

    // Check network connectivity
    final networkStatus = await _checkNetworkHealth();
    if (!networkStatus) {
      warnings.add('Network connectivity issues detected');
    }

    return AppHealthReport(
      isHealthy: issues.isEmpty,
      issues: issues,
      warnings: warnings,
      performanceSummary: performanceSummary,
      errorCount: errors.length,
      timestamp: DateTime.now(),
    );
  }

  Future<bool> _checkNetworkHealth() async {
    try {
      final result = await InternetAddress.lookup('google.com');
      return result.isNotEmpty && result[0].rawAddress.isNotEmpty;
    } catch (e) {
      return false;
    }
  }
}

// Data models
class PerformanceMetric {
  final String operation;
  final Duration duration;
  final DateTime timestamp;

  PerformanceMetric({
    required this.operation,
    required this.duration,
    required this.timestamp,
  });
}

class PerformanceSummary {
  final int totalOperations;
  final double averageDuration;
  final int slowOperations;
  final List<PerformanceMetric> metrics;

  PerformanceSummary({
    required this.totalOperations,
    required this.averageDuration,
    required this.slowOperations,
    required this.metrics,
  });
}

class AppError {
  final String error;
  final String? stackTrace;
  final String? context;
  final Map<String, dynamic>? additionalData;
  final DateTime timestamp;

  AppError({
    required this.error,
    this.stackTrace,
    this.context,
    this.additionalData,
    required this.timestamp,
  });
}

class AppHealthReport {
  final bool isHealthy;
  final List<String> issues;
  final List<String> warnings;
  final PerformanceSummary performanceSummary;
  final int errorCount;
  final DateTime timestamp;

  AppHealthReport({
    required this.isHealthy,
    required this.issues,
    required this.warnings,
    required this.performanceSummary,
    required this.errorCount,
    required this.timestamp,
  });
}

// Performance optimization utilities
class OptimizationUtils {
  // Debounce function calls
  static Timer? _debounceTimer;
  static void debounce(Duration delay, VoidCallback callback) {
    _debounceTimer?.cancel();
    _debounceTimer = Timer(delay, callback);
  }

  // Throttle function calls
  static DateTime? _lastThrottleTime;
  static void throttle(Duration delay, VoidCallback callback) {
    final now = DateTime.now();
    if (_lastThrottleTime == null || now.difference(_lastThrottleTime!) >= delay) {
      _lastThrottleTime = now;
      callback();
    }
  }

  // Memory cleanup
  static void cleanupMemory() {
    // Force garbage collection (not recommended for production)
    if (kDebugMode) {
      print('🧹 Performing memory cleanup');
    }
  }

  // Image optimization
  static String getOptimizedImageUrl(String originalUrl, {int? width, int? height}) {
    // Add image optimization parameters
    final uri = Uri.parse(originalUrl);
    final params = <String, String>{};
    
    if (width != null) params['w'] = width.toString();
    if (height != null) params['h'] = height.toString();
    params['q'] = '80'; // Quality
    params['f'] = 'webp'; // Format
    
    return uri.replace(queryParameters: {...uri.queryParameters, ...params}).toString();
  }
}