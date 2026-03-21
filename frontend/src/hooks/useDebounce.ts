import { useState, useEffect } from 'react';

/**
 * useDebounce — Delays updating the returned value until `delay` ms
 * have passed since the last change to `value`.
 *
 * @param value  The value to debounce (any type)
 * @param delay  Debounce delay in ms (default: 500ms)
 * @returns      The debounced value
 */
export function useDebounce<T>(value: T, delay = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
