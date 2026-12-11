import {defineConfig} from '@playwright/test';
import p0 from './playwright.p0.config';
export default defineConfig({...p0,testMatch:'**/w1-design-baseline.audit.mjs',reporter:[['list'],['html',{open:'never'}]]});
