// Production-safe error handling for realtime operations
export class RealtimeErrorHandler {
  private static logError(context: string, error?: any) {
    // Sanitize error messages to prevent log injection
    const sanitizedContext = String(context).replace(/[\r\n]/g, ' ').slice(0, 100);
    console.error(`Realtime error in ${sanitizedContext}`);
    
    // In production, send to monitoring service
    if (process.env.NODE_ENV === 'production') {
      // Send to your monitoring service (e.g., Sentry, DataDog)
      // this.sendToMonitoring(sanitizedContext, error);
    }
  }

  static handleRealtimeError(context: string, error?: any) {
    this.logError(context, error);
    
    // Don't throw - realtime failures should not break the app
    return null;
  }

  static validatePayload(payload: any): boolean {
    try {
      return payload && typeof payload === 'object' && payload.new;
    } catch {
      return false;
    }
  }

  static sanitizeNotificationContent(content: string): string {
    if (!content || typeof content !== 'string') return '';
    return content.replace(/[\r\n]/g, ' ').slice(0, 200);
  }
}

// Wrapper for realtime handlers with error boundaries
export function withRealtimeErrorBoundary<T extends any[]>(
  handler: (...args: T) => void,
  context: string
) {
  return (...args: T) => {
    try {
      handler(...args);
    } catch (error) {
      RealtimeErrorHandler.handleRealtimeError(context, error);
    }
  };
}