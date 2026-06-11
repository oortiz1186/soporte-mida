"use client";

import { useEffect } from "react";
import { supabase } from "../lib/supabase";

type UseIdleLogoutOptions = {
  timeoutHours?: number;
  warningMinutes?: number;
  onWarning?: (minutes: number) => void;
};

const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "click",
] as const;

export function useIdleLogout({
  timeoutHours = 8,
  warningMinutes = 5,
  onWarning,
}: UseIdleLogoutOptions = {}) {
  useEffect(() => {
    const timeoutMs = timeoutHours * 60 * 60 * 1000;
    const warningMs = Math.max(timeoutMs - warningMinutes * 60 * 1000, 0);

    let logoutTimer: number | null = null;
    let warningTimer: number | null = null;

    async function logoutByInactivity() {
      await supabase.auth.signOut();
      window.location.href = "/login";
    }

    function resetTimers() {
      if (logoutTimer) {
        window.clearTimeout(logoutTimer);
      }

      if (warningTimer) {
        window.clearTimeout(warningTimer);
      }

      if (warningMs > 0) {
        warningTimer = window.setTimeout(() => {
          onWarning?.(warningMinutes);
        }, warningMs);
      }

      logoutTimer = window.setTimeout(() => {
        logoutByInactivity();
      }, timeoutMs);
    }

    resetTimers();

    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, resetTimers, { passive: true });
    });

    return () => {
      if (logoutTimer) {
        window.clearTimeout(logoutTimer);
      }

      if (warningTimer) {
        window.clearTimeout(warningTimer);
      }
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, resetTimers);
      });
    };
  }, [timeoutHours, warningMinutes, onWarning]);
}
