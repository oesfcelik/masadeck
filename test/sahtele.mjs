// Bilgisayara dokunan iki dosyanın (Windows köprüsü, program açma) yerine sahtelerini koyar
import { register } from 'node:module'; const u = f => new URL(f, import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`const M={'/bridge.js':'${u('./sahte-kopru.mjs')}','/program.js':'${u('./sahte-program.mjs')}'};export async function resolve(s,c,n){for(const k in M)if(s.endsWith(k))return{url:M[k],shortCircuit:true};return n(s,c)}`));
