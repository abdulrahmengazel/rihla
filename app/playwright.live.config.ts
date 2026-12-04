import {defineConfig} from '@playwright/test';
import local from './playwright.config';
export default defineConfig({...local,testMatch:'**/mushaf-live-providers.spec.ts',testIgnore:[]});
