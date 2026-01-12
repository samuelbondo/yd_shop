import { supabase } from './supabase';
export interface ErrorLog {
  id?: string;
  level: 'error' | 'warning' | 'info' | 'debug';
  message: string;
  stack?: string;
  context?: Record<string, any>;
  user_id?: string;
  session_id?: string;
  url?: string;
  user_agent?: string;
  timestamp?: string;
}
export class ErrorHandler {
  private static instance: ErrorHandler;
  private sessionId: string;
  constructor() {
    this.sessionId = this.generateSessionId();
    this.setupGlobalErrorHandlers();
  }
  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler();
    }
    return ErrorHandler.instance;
  }
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  private setupGlobalErrorHandlers(): void {
    window.addEventListener('unhandledrejection', (event) => {
      this.logError({
        level: 'error',
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        context: { type: 'unhandledrejection' }
      });
    });
    window.addEventListener('error', (event) => {
      this.logError({
        level: 'error',
        message: event.message,
        stack: event.error?.stack,
        context: {
          type: 'javascript_error',
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        }
      });
    });
  }
  async logError(errorLog: Omit<ErrorLog, 'id' | 'timestamp'>): Promise<void> {
    try {
      const logEntry: ErrorLog = {
        ...errorLog,
        session_id: this.sessionId,
        url: window.location.href,
        user_agent: navigator.userAgent,
        timestamp: new Date().toISOString()
      };
      if (process.env.NODE_ENV === 'development') {
        console.group(`🚨 ${logEntry.level.toUpperCase()}: ${logEntry.message}`);
        if (logEntry.stack) 
        console.groupEnd();
      }
      // Swallow error logging failures in production
      try {
        const { error: insertError } = await supabase.from('error_logs').insert(logEntry);
        if (insertError && process.env.NODE_ENV === 'development') {
          console.warn('Error logging failed:', insertError.message);
        }
      } catch (dbError) {
        // Completely silent in production to prevent console spam
        if (process.env.NODE_ENV === 'development') {
          console.warn('Error logging database unavailable');
        }
      }
      if (logEntry.level === 'error') {
        this.sendToMonitoringService(logEntry);
      }
    } catch (error) {
      console.error('Failed to log error:', error);
    }
  }
  private async sendToMonitoringService(errorLog: ErrorLog): Promise<void> {
    try {
      const webhookUrl = process.env.REACT_APP_ERROR_WEBHOOK_URL;
      if (webhookUrl) {
        // Validate URL to prevent SSRF
        const url = new URL(webhookUrl);
        const allowedHosts = ['hooks.slack.com', 'discord.com', 'api.sentry.io', 'webhook.site'];
        const isAllowedProtocol = ['https:'].includes(url.protocol);
        const isAllowedHost = allowedHosts.some(host => url.hostname.endsWith(host));
        
        if (!isAllowedProtocol || !isAllowedHost) {
          console.error('Invalid webhook URL - only HTTPS URLs to approved services are allowed');
          return;
        }
        
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(errorLog)
        });
      }
    } catch (error) {
      console.error('Failed to send error to monitoring service:', error);
    }
  }
  async withErrorHandling<T>(
    operation: () => Promise<T>,
    context?: Record<string, any>
  ): Promise<T | null> {
    try {
      return await operation();
    } catch (error) {
      await this.logError({
        level: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        context: { ...context, operation: operation.name }
      });
      return null;
    }
  }
  async handleDatabaseError(error: any, operation: string, context?: Record<string, any>): Promise<void> {
    await this.logError({
      level: 'error',
      message: `Database Error in ${operation}: ${error.message}`,
      stack: error.stack,
      context: {
        ...context,
        operation,
        error_code: error.code,
        error_details: error.details
      }
    });
  }
  async handleApiError(error: any, endpoint: string, context?: Record<string, any>): Promise<void> {
    await this.logError({
      level: 'error',
      message: `API Error at ${endpoint}: ${error.message}`,
      stack: error.stack,
      context: {
        ...context,
        endpoint,
        status: error.status,
        response: error.response
      }
    });
  }
  async handleUserActionError(error: any, action: string, userId?: string): Promise<void> {
    await this.logError({
      level: 'error',
      message: `User Action Error (${action}): ${error.message}`,
      stack: error.stack,
      user_id: userId,
      context: { action, user_action: true }
    });
  }
  async logPerformance(metric: string, value: number, context?: Record<string, any>): Promise<void> {
    await this.logError({
      level: 'info',
      message: `Performance Metric: ${metric} = ${value}ms`,
      context: {
        ...context,
        metric,
        value,
        type: 'performance'
      }
    });
  }
  async handleBusinessLogicError(message: string, context?: Record<string, any>): Promise<void> {
    await this.logError({
      level: 'warning',
      message: `Business Logic Warning: ${message}`,
      context: {
        ...context,
        type: 'business_logic'
      }
    });
  }
  async logSecurityEvent(event: string, severity: 'low' | 'medium' | 'high', context?: Record<string, any>): Promise<void> {
    await this.logError({
      level: severity === 'high' ? 'error' : 'warning',
      message: `Security Event: ${event}`,
      context: {
        ...context,
        type: 'security',
        severity
      }
    });
  }
}
export const createErrorLogsTable = async (): Promise<void> => {
  const { error } = await supabase.rpc('create_error_logs_table');
  if (error) {
    console.error('Failed to create error logs table:', error);
  }
};
export const errorHandler = ErrorHandler.getInstance();;