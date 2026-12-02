'use client';

import { useEffect } from 'react';
import { captureRef } from './ref';

/** Remembers ?ref= from an influencer link on whatever page it lands on. */
export function RefCapture() {
  useEffect(() => {
    captureRef();
  }, []);
  return null;
}
