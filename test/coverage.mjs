import fs from 'node:fs'; import {CATALOG,SKIPPED} from '../shared/catalog.js';
const ref=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).map(x=>x.type), mine=new Set(CATALOG.map(x=>x.type)), sk=new Set(SKIPPED.map(x=>x[0]));
console.log('onun',ref.length,'bizim',mine.size,'atlanan',sk.size,'kısmi',CATALOG.filter(x=>x.st=='kismi').length);
console.log('eksik:',ref.filter(t=>!mine.has(t)&&!sk.has(t)).join(', ')||'yok','| fazladan:',[...mine].filter(t=>!ref.includes(t)).join(', '),'| yinelenen:',CATALOG.length-mine.size);
