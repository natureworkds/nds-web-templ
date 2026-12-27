#!/usr/bin/env node

// Stable source-time launcher: pnpm links it before postinstall compiles dist.
import { setupCli } from './dist/src/index.js';

void setupCli().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
