import { useEffect, useRef } from 'react';

interface AutosaveOptions {
  delay?: number;
  onSave: () => Promise<void> | void;
  enabled?: boolean;
}

// Global suspension mechanism to prevent race conditions
let autosaveSuspendedUntil = 0;

export function suspendAutosave(durationMs: number) {
  autosaveSuspendedUntil = Date.now() + durationMs;
  console.log(`🔒 Autosave suspended for ${durationMs}ms to prevent race conditions`);
}

export function useAutosave(data: any, options: AutosaveOptions) {
  const { delay = 2000, onSave, enabled = true } = options;
  const timeoutRef = useRef<NodeJS.Timeout>();
  const lastSavedRef = useRef<string>('');
  const isSavingRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    // Check if autosave is currently suspended (to prevent race conditions)
    if (Date.now() < autosaveSuspendedUntil) {
      console.log('⏸️ Autosave blocked: still suspended');
      return;
    }

    const currentData = JSON.stringify(data);

    if (currentData === lastSavedRef.current || isSavingRef.current) {
      return;
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(async () => {
      // Double-check suspension before saving
      if (Date.now() < autosaveSuspendedUntil) {
        console.log('⏸️ Autosave cancelled: suspension active');
        return;
      }

      isSavingRef.current = true;
      try {
        await onSave();
        lastSavedRef.current = currentData;
      } catch (error) {
        console.error('Autosave error:', error);
      } finally {
        isSavingRef.current = false;
      }
    }, delay);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, delay, onSave, enabled]);
}
