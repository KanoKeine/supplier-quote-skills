'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=s=>fs.readFileSync(path.join(__dirname,s),'utf8').replace(/\r\n?/g,'\n');
const digest=s=>crypto.createHash('sha256').update(s).digest('base64');
const files={main:read('examples/supplier-quotes.csv'),alt:read('examples/price-break.csv')};
const src=[read('src/core.js'),read('src/copy.js'),'const Samples='+JSON.stringify(files).replaceAll('<','\\u003c')+';',read('src/app.js')].join('\n');
const styles=read('src/style.css');
if(/<\/script/i.test(src)||/<\/style/i.test(styles))throw Error('Inline delimiter');
const html=read('src/index.tpl').replace('<html',()=>'<\u0021--\n'+read('LICENSE')+'-->\n<html')
 .replace('__JS_HASH__',digest(src)).replace('__CSS_HASH__',digest(styles))
 .replace('__JS__',()=>src).replace('__CSS__',()=>styles);
fs.writeFileSync(path.join(__dirname,'Case-Breaks.html'),html);
console.log('Case-Breaks.html',Buffer.byteLength(html),'bytes');
