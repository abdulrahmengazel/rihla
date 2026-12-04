import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./qa',testMatch:'**/w1-release-rollback.audit.mjs',workers:1,timeout:120000,
 use:{baseURL:'http://127.0.0.1:4185',browserName:'chromium',trace:'off',screenshot:'only-on-failure',viewport:{width:390,height:844}},
 webServer:{command:'node scripts/w1-release-switch-server.mjs',url:'http://127.0.0.1:4185/__release',reuseExistingServer:false},
 reporter:[['list'],['html',{open:'never'}]]
});
