import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

export function useSessionHealth(onSessionStale?: () => void) {
  const lastActivityRef = useRef(Date.now());
  const healthCheckRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    // Track user activity
    const updateActivity = () => {
      lastActivityRef.current = Date.now();
    };

    // Silent session health check
    const checkSessionHealth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          onSessionStale?.();
        }
      } catch (error) {
        // Session likely stale, trigger refresh
        onSessionStale?.();
      }
    };

    // Check every 5 minutes if user has been active
    healthCheckRef.current = setInterval(() => {
      const timeSinceActivity = Date.now() - lastActivityRef.current;
      if (timeSinceActivity < 10 * 60 * 1000) { // 10 minutes
        checkSessionHealth();
      }
    }, 5 * 60 * 1000);

    // Listen for user activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    events.forEach(event => {
      document.addEventListener(event, updateActivity, { passive: true });
    });

    return () => {
      if (healthCheckRef.current) {
        clearInterval(healthCheckRef.current);
      }
      events.forEach(event => {
        document.removeEventListener(event, updateActivity);
      });
    };
  }, [onSessionStale]);
}