import {defineConfig} from '@playwright/test';
import local from './playwright.config';
export default defineConfig({
 ...local,
 testMatch:'**/mushaf-integrated-p0.audit.mjs',
 testIgnore:[],
 workers:1,
 timeout:120000,
 use:{...local.use,serviceWorkers:'block',trace:'off',...(process.env.RIHLA_P0_METADATA_ONLY==='1'?{screenshot:'off' as const,video:'off' as const}:{})},
 projects:[
  {name:'chromium-mobile',use:{browserName:'chromium',viewport:{width:390,height:844}}},
  {name:'webkit-mobile',use:{browserName:'webkit',viewport:{width:390,height:844}}},
  {name:'chromium-desktop',use:{browserName:'chromium',viewport:{width:1280,height:900}}},
  {name:'webkit-desktop',use:{browserName:'webkit',viewport:{width:1280,height:900}}}
 ]
});
