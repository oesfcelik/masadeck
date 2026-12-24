import * as b from '../server/bridge.js';
const t0=Date.now(); b.start(); const got={};
const T=setTimeout(()=>{console.log('ZAMAN AŞIMI',b.state);process.exit(1)},40000);
b.bus.once('ready',async()=>{ console.log('hazır',Date.now()-t0,'ms',b.state);
 for(const f of ['net','slow','procs','audio','levels','fg','priv','media','spec']){b.watch(f,true);b.bus.on(f,d=>{(got[f]??=[]).push(d)})}
 await new Promise(r=>setTimeout(r,6500));
 for(const f in got){let s=JSON.stringify(got[f].at(-1)); if(f==='fg')s=Object.keys(got[f].at(-1)).join(); if(f==='media')s=JSON.stringify({n:got[f].at(-1).all.length,keys:Object.keys(got[f].at(-1).cur||{})}); console.log(f,'x'+got[f].length,s.slice(0,420))}
 for(const [c,a] of [['wins'],['modes'],['icon',{n:'explorer'}],['protect',{s:'gizli ş'}]]){try{const r=await b.call(c,a);console.log(c,Array.isArray(r)?r.length+' pencere':JSON.stringify(r).slice(0,160)); if(c==='protect')console.log(' geri:',await b.call('unprotect',{s:r}))}catch(e){console.log(c,'HATA',e.message)}}
 clearTimeout(T); b.stop(); setTimeout(()=>process.exit(0),500);
});
