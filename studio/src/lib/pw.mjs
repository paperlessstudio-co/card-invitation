// Uses the globally installed Playwright when present (cloud sandbox), else a local install.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');
