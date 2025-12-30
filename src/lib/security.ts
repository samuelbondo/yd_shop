// Production security service for authentication, authorization, and data protection
import { supabase } from './supabase';
import { errorHandler } from './errorHandler';
import { User } from '../types';

export interface SecurityConfig {
  maxLoginAttempts: number;
  lockoutDuration: number; // minutes
  passwordMinLength: number;
  sessionTimeout: number; // minutes
  requireEmailVerification: boolean;
  enableTwoFactor: boolean;
}

export interface SecurityEvent {
  type: 'login_attempt' | 'login_success' | 'login_failure' | 'logout' | 'password_change' | 'role_change' | 'suspicious_activity';
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export class SecurityService {
  private static instance: SecurityService;
  private config: SecurityConfig = {
    maxLoginAttempts: 5,
    lockoutDuration: 30,
    passwordMinLength: 8,
    sessionTimeout: 120,
    requireEmailVerification: true,
    enableTwoFactor: false
  };

  static getInstance(): SecurityService {
    if (!SecurityService.instance) {
      SecurityService.instance = new SecurityService();
    }
    return SecurityService.instance;
  }

  // Enhanced authentication with security checks
  async authenticateUser(email: string, password: string): Promise<{ user: User | null; error?: string }> {
    try {
      // Check for account lockout
      const isLocked = await this.isAccountLocked(email);
      if (isLocked) {
        await this.logSecurityEvent({
          type: 'login_attempt',
          details: { email, reason: 'account_locked' },
          severity: 'medium'
        });
        return { user: null, error: 'Account is temporarily locked due to multiple failed login attempts' };
      }

      // Attempt authentication
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        await this.handleFailedLogin(email);
        await this.logSecurityEvent({
          type: 'login_failure',
          details: { email, error: error.message },
          severity: 'medium'
        });
        return { user: null, error: error.message };
      }

      if (data.user) {
        // Clear failed login attempts on successful login
        await this.clearFailedLoginAttempts(email);
        
        // Get user profile
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profile) {
          // Check if email verification is required
          if (this.config.requireEmailVerification && !profile.email_verified) {
            await this.logSecurityEvent({
              type: 'login_attempt',
              userId: profile.id,
              details: { reason: 'email_not_verified' },
              severity: 'low'
            });
            return { user: null, error: 'Please verify your email address before logging in' };
          }

          // Check if account is active
          if (!profile.is_active) {
            await this.logSecurityEvent({
              type: 'login_attempt',
              userId: profile.id,
              details: { reason: 'account_inactive' },
              severity: 'medium'
            });
            return { user: null, error: 'Your account has been deactivated. Please contact support.' };
          }

          // Log successful login
          await this.logSecurityEvent({
            type: 'login_success',
            userId: profile.id,
            severity: 'low'
          });

          // Update last login timestamp
          await supabase
            .from('users')
            .update({ updated_at: new Date().toISOString() })
            .eq('id', profile.id);

          return { user: profile };
        }
      }

      return { user: null, error: 'Authentication failed' };
    } catch (error) {
      await errorHandler.handleApiError(error, 'authenticateUser');
      return { user: null, error: 'An unexpected error occurred during authentication' };
    }
  }

  // Role-based access control
  async checkPermission(userId: string, resource: string, action: string): Promise<boolean> {
    try {
      const { data: user } = await supabase
        .from('users')
        .select('role, is_active')
        .eq('id', userId)
        .single();

      if (!user || !user.is_active) {
        return false;
      }

      // Define role permissions
      const permissions = {
        admin: ['*'], // Admin has all permissions
        vendor: [
          'products:create', 'products:read', 'products:update', 'products:delete',
          'orders:read', 'orders:update',
          'profile:read', 'profile:update'
        ],
        rider: [
          'deliveries:read', 'deliveries:update',
          'orders:read',
          'profile:read', 'profile:update'
        ],
        customer: [
          'products:read',
          'orders:create', 'orders:read',
          'cart:create', 'cart:read', 'cart:update', 'cart:delete',
          'profile:read', 'profile:update'
        ]
      };

      const userPermissions = permissions[user.role as keyof typeof permissions] || [];
      const requiredPermission = `${resource}:${action}`;

      return userPermissions.includes('*') || userPermissions.includes(requiredPermission);
    } catch (error) {
      await errorHandler.handleApiError(error, 'checkPermission');
      return false;
    }
  }

  // Data sanitization and validation
  sanitizeInput(input: string): string {
    return input
      .trim()
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+\s*=/gi, ''); // Remove event handlers
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < this.config.passwordMinLength) {
      errors.push(`Password must be at least ${this.config.passwordMinLength} characters long`);
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return { isValid: errors.length === 0, errors };
  }

  // Rate limiting
  async checkRateLimit(identifier: string, action: string, limit: number, windowMinutes: number): Promise<boolean> {
    try {
      const windowStart = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString();
      
      const { count } = await supabase
        .from('security_events')
        .select('*', { count: 'exact', head: true })
        .eq('identifier', identifier)
        .eq('action', action)
        .gte('created_at', windowStart);

      return (count || 0) < limit;
    } catch (error) {
      await errorHandler.handleApiError(error, 'checkRateLimit');
      return false;
    }
  }

  // Account lockout management
  private async isAccountLocked(email: string): Promise<boolean> {
    try {
      const { data } = await supabase
        .from('failed_login_attempts')
        .select('attempts, last_attempt')
        .eq('email', email)
        .single();

      if (!data) return false;

      const lockoutEnd = new Date(data.last_attempt);
      lockoutEnd.setMinutes(lockoutEnd.getMinutes() + this.config.lockoutDuration);

      return data.attempts >= this.config.maxLoginAttempts && new Date() < lockoutEnd;
    } catch (error) {
      return false;
    }
  }

  private async handleFailedLogin(email: string): Promise<void> {
    try {
      const { data } = await supabase
        .from('failed_login_attempts')
        .select('attempts')
        .eq('email', email)
        .single();

      if (data) {
        await supabase
          .from('failed_login_attempts')
          .update({
            attempts: data.attempts + 1,
            last_attempt: new Date().toISOString()
          })
          .eq('email', email);
      } else {
        await supabase
          .from('failed_login_attempts')
          .insert({
            email,
            attempts: 1,
            last_attempt: new Date().toISOString()
          });
      }
    } catch (error) {
      await errorHandler.handleApiError(error, 'handleFailedLogin');
    }
  }

  private async clearFailedLoginAttempts(email: string): Promise<void> {
    try {
      await supabase
        .from('failed_login_attempts')
        .delete()
        .eq('email', email);
    } catch (error) {
      await errorHandler.handleApiError(error, 'clearFailedLoginAttempts');
    }
  }

  // Security event logging
  async logSecurityEvent(event: SecurityEvent): Promise<void> {
    try {
      await supabase.from('security_events').insert({
        type: event.type,
        user_id: event.userId,
        ip_address: event.ipAddress || this.getClientIP(),
        user_agent: event.userAgent || navigator.userAgent,
        details: event.details || {},
        severity: event.severity,
        created_at: new Date().toISOString()
      });

      // Log critical events to error handler
      if (event.severity === 'critical') {
        await errorHandler.logSecurityEvent(
          `Critical security event: ${event.type}`,
          'high',
          event.details
        );
      }
    } catch (error) {
      await errorHandler.handleApiError(error, 'logSecurityEvent');
    }
  }

  // Session management
  async validateSession(userId: string): Promise<boolean> {
    try {
      const { data: session } = await supabase.auth.getSession();
      
      if (!session.session) {
        return false;
      }

      // Check session timeout
      const sessionStart = new Date(session.session.created_at);
      const now = new Date();
      const sessionAge = (now.getTime() - sessionStart.getTime()) / (1000 * 60); // minutes

      if (sessionAge > this.config.sessionTimeout) {
        await supabase.auth.signOut();
        await this.logSecurityEvent({
          type: 'logout',
          userId,
          details: { reason: 'session_timeout' },
          severity: 'low'
        });
        return false;
      }

      return true;
    } catch (error) {
      await errorHandler.handleApiError(error, 'validateSession');
      return false;
    }
  }

  // Data encryption helpers
  async encryptSensitiveData(data: string): Promise<string> {
    // In production, use proper encryption library
    return btoa(data); // Base64 encoding as placeholder
  }

  async decryptSensitiveData(encryptedData: string): Promise<string> {
    // In production, use proper decryption
    return atob(encryptedData); // Base64 decoding as placeholder
  }

  // Audit trail
  async createAuditLog(action: string, resourceType: string, resourceId: string, userId: string, changes?: Record<string, any>): Promise<void> {
    try {
      await supabase.from('audit_logs').insert({
        action,
        resource_type: resourceType,
        resource_id: resourceId,
        user_id: userId,
        changes: changes || {},
        ip_address: this.getClientIP(),
        user_agent: navigator.userAgent,
        created_at: new Date().toISOString()
      });
    } catch (error) {
      await errorHandler.handleApiError(error, 'createAuditLog');
    }
  }

  // Utility methods
  private getClientIP(): string {
    // In production, this would get the actual client IP
    return 'unknown';
  }

  // Security headers and CSP
  getSecurityHeaders(): Record<string, string> {
    return {
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https:;",
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()'
    };
  }

  // Password strength checker
  checkPasswordStrength(password: string): { score: number; feedback: string[] } {
    let score = 0;
    const feedback: string[] = [];

    if (password.length >= 8) score += 1;
    else feedback.push('Use at least 8 characters');

    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('Add lowercase letters');

    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('Add uppercase letters');

    if (/\d/.test(password)) score += 1;
    else feedback.push('Add numbers');

    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 1;
    else feedback.push('Add special characters');

    if (password.length >= 12) score += 1;

    return { score, feedback };
  }
}

export const securityService = SecurityService.getInstance();