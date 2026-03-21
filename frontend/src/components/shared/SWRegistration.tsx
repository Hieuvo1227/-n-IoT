"use client";

import { useEffect } from 'react';

export default function SWRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          console.log('SAMS PWA Service Worker registered:', registration.scope);
        })
        .catch((error) => {
          console.error('SAMS PWA Service Worker registration failed:', error);
        });
    }
  }, []);

  return null;
}
