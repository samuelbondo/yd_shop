import { useEffect, useRef, useState } from 'react';

interface PerformanceMetrics {
  loadTime: number;
  cacheHitRate: number;
  totalRequests: number;
  cacheHits: number;
  renderTime: number;
}

export const usePerformanceMonitor = (componentName: string) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    loadTime: 0,
    cacheHitRate: 0,
    totalRequests: 0,
    cacheHits: 0,
    renderTime: 0
  });

  const startTime = useRef<number>(Date.now());
  const renderStartTime = useRef<number>(Date.now());
  const requestCount = useRef<number>(0);
  const cacheHitCount = useRef<number>(0);

  // Track component mount time
  useEffect(() => {
    renderStartTime.current = Date.now();
  }, []);

  // Track render completion
  useEffect(() => {
    const renderTime = Date.now() - renderStartTime.current;
    setMetrics(prev => ({ ...prev, renderTime }));
  });

  // Methods to track performance
  const trackRequest = (fromCache: boolean = false) => {
    requestCount.current += 1;
    if (fromCache) {
      cacheHitCount.current += 1;
    }
    
    const cacheHitRate = requestCount.current > 0 
      ? (cacheHitCount.current / requestCount.current) * 100 
      : 0;

    setMetrics(prev => ({
      ...prev,
      totalRequests: requestCount.current,
      cacheHits: cacheHitCount.current,
      cacheHitRate
    }));
  };

  const trackLoadComplete = () => {
    const loadTime = Date.now() - startTime.current;
    setMetrics(prev => ({ ...prev, loadTime }));
  };

  const resetMetrics = () => {
    startTime.current = Date.now();
    renderStartTime.current = Date.now();
    requestCount.current = 0;
    cacheHitCount.current = 0;
    setMetrics({
      loadTime: 0,
      cacheHitRate: 0,
      totalRequests: 0,
      cacheHits: 0,
      renderTime: 0
    });
  };

  // Log performance metrics in development
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && metrics.loadTime > 0) {
      console.group(`🚀 Performance Metrics - ${componentName}`);
      console.log(`⏱️  Total Load Time: ${metrics.loadTime}ms`);
      console.log(`🎨 Render Time: ${metrics.renderTime}ms`);
      console.log(`📊 Cache Hit Rate: ${metrics.cacheHitRate.toFixed(1)}%`);
      console.log(`🔄 Total Requests: ${metrics.totalRequests}`);
      console.log(`💾 Cache Hits: ${metrics.cacheHits}`);
      console.groupEnd();
    }
  }, [metrics, componentName]);

  return {
    metrics,
    trackRequest,
    trackLoadComplete,
    resetMetrics
  };
};

// Performance observer for Core Web Vitals
export const useWebVitals = () => {
  const [vitals, setVitals] = useState({
    lcp: 0, // Largest Contentful Paint
    fid: 0, // First Input Delay
    cls: 0, // Cumulative Layout Shift
    fcp: 0, // First Contentful Paint
    ttfb: 0 // Time to First Byte
  });

  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined') return;

    // Largest Contentful Paint
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      setVitals(prev => ({ ...prev, lcp: lastEntry.startTime }));
    });

    // First Input Delay
    const fidObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry) => {
        setVitals(prev => ({ ...prev, fid: entry.processingStart - entry.startTime }));
      });
    });

    // Cumulative Layout Shift
    const clsObserver = new PerformanceObserver((list) => {
      let clsValue = 0;
      const entries = list.getEntries();
      entries.forEach((entry) => {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      });
      setVitals(prev => ({ ...prev, cls: clsValue }));
    });

    try {
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
      fidObserver.observe({ entryTypes: ['first-input'] });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

      // First Contentful Paint and TTFB from Navigation Timing
      const navigationEntries = performance.getEntriesByType('navigation');
      if (navigationEntries.length > 0) {
        const nav = navigationEntries[0] as PerformanceNavigationTiming;
        setVitals(prev => ({
          ...prev,
          ttfb: nav.responseStart - nav.requestStart,
          fcp: nav.loadEventEnd - nav.navigationStart
        }));
      }
    } catch (error) {
      console.warn('Performance Observer not supported:', error);
    }

    return () => {
      lcpObserver.disconnect();
      fidObserver.disconnect();
      clsObserver.disconnect();
    };
  }, []);

  return vitals;
};

// Hook for measuring specific operations
export const useOperationTimer = () => {
  const timers = useRef<Map<string, number>>(new Map());

  const startTimer = (operationName: string) => {
    timers.current.set(operationName, Date.now());
  };

  const endTimer = (operationName: string): number => {
    const startTime = timers.current.get(operationName);
    if (!startTime) {
      console.warn(`Timer "${operationName}" was not started`);
      return 0;
    }

    const duration = Date.now() - startTime;
    timers.current.delete(operationName);

    if (process.env.NODE_ENV === 'development') {
      console.log(`⏱️ ${operationName}: ${duration}ms`);
    }

    return duration;
  };

  return { startTimer, endTimer };
};