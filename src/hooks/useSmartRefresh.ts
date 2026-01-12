import { useEffect, useCallback } from 'react';
import { smartRefreshService } from '../lib/smartRefreshService';

export function useSmartRefresh(componentId: string, refreshCallback: () => void) {
  const refresh = useCallback(refreshCallback, [refreshCallback]);

  useEffect(() => {
    // Register component for smart refresh
    smartRefreshService.register(componentId, refresh);

    return () => {
      // Cleanup on unmount
      smartRefreshService.unregister(componentId);
    };
  }, [componentId, refresh]);

  // Return manual refresh function
  return useCallback(() => {
    smartRefreshService.refresh(componentId);
  }, [componentId]);
}