import { supabase } from './supabase';

class SmartRefreshService {
  private refreshCallbacks: Map<string, () => void> = new Map();
  private lastRefresh: Map<string, number> = new Map();
  private refreshInterval: NodeJS.Timeout | null = null;

  // Register a component for smart refresh
  register(componentId: string, refreshCallback: () => void) {
    this.refreshCallbacks.set(componentId, refreshCallback);
    this.lastRefresh.set(componentId, Date.now());
    
    // Start refresh timer if not already running
    if (!this.refreshInterval) {
      this.startRefreshTimer();
    }
  }

  // Unregister component
  unregister(componentId: string) {
    this.refreshCallbacks.delete(componentId);
    this.lastRefresh.delete(componentId);
    
    // Stop timer if no components registered
    if (this.refreshCallbacks.size === 0 && this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
    }
  }

  // Smart refresh timer - only refreshes when needed
  private startRefreshTimer() {
    this.refreshInterval = setInterval(async () => {
      const now = Date.now();
      
      // Check if session is still valid
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        
        // Refresh components that haven't been refreshed in 10 minutes
        this.refreshCallbacks.forEach((callback, componentId) => {
          const lastRefresh = this.lastRefresh.get(componentId) || 0;
          if (now - lastRefresh > 10 * 60 * 1000) { // 10 minutes
            callback();
            this.lastRefresh.set(componentId, now);
          }
        });
      } catch (error) {
        // Session invalid, trigger refresh for all components
        this.refreshCallbacks.forEach(callback => callback());
      }
    }, 5 * 60 * 1000); // Check every 5 minutes
  }

  // Manual refresh for specific component
  refresh(componentId: string) {
    const callback = this.refreshCallbacks.get(componentId);
    if (callback) {
      callback();
      this.lastRefresh.set(componentId, Date.now());
    }
  }

  // Refresh all registered components
  refreshAll() {
    const now = Date.now();
    this.refreshCallbacks.forEach((callback, componentId) => {
      callback();
      this.lastRefresh.set(componentId, now);
    });
  }
}

export const smartRefreshService = new SmartRefreshService();