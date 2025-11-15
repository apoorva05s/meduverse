// hooks/useActivityTracker.ts
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';

/**
 * Hook to track user activity and update active study time
 * Tracks: route changes, page visibility, mouse/keyboard activity, idle detection
 */
export function useActivityTracker() {
  const location = useLocation();
  const isActiveRef = useRef(true);
  const lastActivityRef = useRef(Date.now());
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const idleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const accumulatedMinutesRef = useRef(0);
  const IDLE_THRESHOLD = 60000; // 60 seconds of no activity = idle
  const PING_INTERVAL = 45000; // Ping backend every 45 seconds when active

  const markActivity = () => {
    lastActivityRef.current = Date.now();
    if (!isActiveRef.current) {
      isActiveRef.current = true;
      startTracking();
    }
    // Reset idle timeout
    if (idleTimeoutRef.current) {
      clearTimeout(idleTimeoutRef.current);
    }
    idleTimeoutRef.current = setTimeout(() => {
      isActiveRef.current = false;
      stopTracking();
    }, IDLE_THRESHOLD);
  };

  const startTracking = () => {
    // Clear any existing interval
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
    }

    // Ping backend every PING_INTERVAL seconds
    pingIntervalRef.current = setInterval(async () => {
      if (isActiveRef.current && document.visibilityState === 'visible') {
        // Calculate minutes since last ping (or start)
        const now = Date.now();
        const elapsedMs = now - lastActivityRef.current;
        const elapsedMinutes = elapsedMs / 60000; // Convert to minutes
        
        // Only ping if we've accumulated at least 0.5 minutes
        if (elapsedMinutes >= 0.5) {
          try {
            await api.updateActiveTime(elapsedMinutes);
            accumulatedMinutesRef.current = 0;
            lastActivityRef.current = now;
          } catch (error) {
            console.error('Failed to update active time:', error);
          }
        }
      }
    }, PING_INTERVAL);
  };

  const stopTracking = () => {
    // Send final accumulated time before stopping
    const now = Date.now();
    const elapsedMs = now - lastActivityRef.current;
    const elapsedMinutes = elapsedMs / 60000;
    
    if (elapsedMinutes > 0.1) {
      api.updateActiveTime(elapsedMinutes).catch(console.error);
    }

    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
  };

  useEffect(() => {
    // Track route changes
    markActivity();

    // Track mouse movement
    const handleMouseMove = () => markActivity();
    const handleKeyPress = () => markActivity();
    const handleClick = () => markActivity();
    const handleScroll = () => markActivity();

    // Track page visibility
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        markActivity();
        startTracking();
      } else {
        stopTracking();
      }
    };

    // Add event listeners
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('keydown', handleKeyPress, { passive: true });
    window.addEventListener('click', handleClick, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Start tracking on mount
    startTracking();

    // Cleanup
    return () => {
      stopTracking();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyPress);
      window.removeEventListener('click', handleClick);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
    };
  }, [location.pathname]); // Re-run on route change
}

