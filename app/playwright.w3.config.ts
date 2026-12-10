import {defineConfig} from '@playwright/test';
import base from './playwright.config';
export default defineConfig({
 ...base,
 testDir:'./qa-w3',
 testIgnore:[],
 outputDir:'test-results-w3',
 projects:[
  {name:'chromium',use:{browserName:'chromium'}},
  {name:'webkit',use:{browserName:'webkit'}}
 ],
 reporter:[['list'],['html',{open:'never',outputFolder:'playwright-report-w3'}]]
});
