import { chromium } from '@playwright/test';

/** Default remains the native Chrome channel; Linux can supply its own Chromium executable. */
export function launchBrowser() {
  const executablePath = process.env.NDS_TEST_EXECUTABLE;
  return chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : { channel: process.env.NDS_TEST_CHANNEL || 'chrome' })
  });
}
