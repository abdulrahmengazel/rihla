import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('api-site',{recursive:true});
await writeFile('api-site/index.html','<!doctype html><html lang="en"><meta charset="utf-8"><title>Rihla API</title><h1>Rihla API</h1><p>Application service.</p></html>');
