import {defineConfig} from '@playwright/test';
import p0 from './playwright.p0.config';
export default defineConfig({...p0,testMatch:'**/w1-chapter-openings.audit.mjs',use:{...p0.use,trace:'off',screenshot:'off',video:'off'},reporter:'line'});
