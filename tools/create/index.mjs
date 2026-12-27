#!/usr/bin/env node
import { runAppScaffoldCli } from './app-scaffold.mjs';
await runAppScaffoldCli(process.argv.slice(2));
