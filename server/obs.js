// OBS WebSocket v5
import crypto from 'node:crypto'; import { config, secret } from './store.js';
let ws, ok = false, id = 0, users = 0, retry, poll; const wait = new Map(); export const obsState = { on: false }; const subs = new Set();
const sha = s => crypto.createHash('sha256').update(s).digest('base64');
export function req(type, data = {}) { return new Promise((res, rej) => { if (!ok) return rej(new Error('OBS bağlı değil')); const k = String(++id), t = setTimeout(() => { wait.delete(k); rej(new Error('OBS cevap vermedi')); }, 5000); wait.set(k, { res, rej, t }); ws.send(JSON.stringify({ op: 6, d: { requestType: type, requestId: k, requestData: data } })); }); }
const emit = () => subs.forEach(f => f({ ...obsState })); const R = (t, d) => req(t, d).catch(() => null);
async function connect() {
  clearTimeout(retry); if (!users || ws) return; const c = config.integ.obs || {}; const pass = await secret('obs.pass').catch(() => ''); let w; try { w = ws = new WebSocket(c.url || 'ws://127.0.0.1:4455'); } catch { obsState.err = 'OBS adresi hatalı'; return emit(); }
  w.onmessage = async e => { const m = JSON.parse(e.data); if (m.op === 0) { const a = m.d.authentication; w.send(JSON.stringify({ op: 1, d: { rpcVersion: 1, eventSubscriptions: 1023, ...(a ? { authentication: sha(sha(pass + a.salt) + a.challenge) } : {}) } })); } if (m.op === 2) { ok = true; obsState.on = true; delete obsState.err; refresh(true); poll = setInterval(() => refresh(), 1000); } if (m.op === 7) { const q = wait.get(m.d.requestId); if (!q) return; wait.delete(m.d.requestId); clearTimeout(q.t); m.d.requestStatus.result ? q.res(m.d.responseData || {}) : q.rej(new Error(m.d.requestStatus.comment || 'OBS bunu yapamadı')); } if (m.op === 5) setTimeout(() => refresh(true), 60); };
  w.onerror = () => {}; w.onclose = e => { if (ws === w) ws = null; ok = false; clearInterval(poll); for (const q of wait.values()) { clearTimeout(q.t); q.rej(new Error('OBS kapandı')); } wait.clear(); Object.keys(obsState).forEach(k => delete obsState[k]); obsState.on = false; obsState.err = e.code === 4009 ? 'OBS parolası yanlış' : 'OBS kapalı'; emit(); if (users) retry = setTimeout(connect, 5000); };
}
let n = 0, busy = false;
async function refresh(full) {
  if (busy) return; busy = true; try {
    const [st, rec, rp, vc] = await Promise.all([R('GetStreamStatus'), R('GetRecordStatus'), R('GetReplayBufferStatus'), R('GetVirtualCamStatus')]); Object.assign(obsState, { live: st?.outputActive, liveT: st?.outputDuration, rec: rec?.outputActive, paused: rec?.outputPaused, recT: rec?.outputDuration, replay: rp ? rp.outputActive : null, vcam: vc ? vc.outputActive : null, drop: st?.outputTotalFrames ? st.outputSkippedFrames / st.outputTotalFrames : 0 });
    if (full || n++ % 4 === 0) { const s = await R('GetSceneList'); if (s) { obsState.scene = s.currentProgramSceneName; obsState.scenes = s.scenes.map(x => x.sceneName).reverse(); const it = await R('GetSceneItemList', { sceneName: obsState.scene }); obsState.items = (it?.sceneItems || []).map(x => ({ id: x.sceneItemId, n: x.sourceName, on: x.sceneItemEnabled })).reverse(); } const tr = await R('GetSceneTransitionList'); if (tr) { obsState.trans = tr.currentSceneTransitionName; obsState.transAll = tr.transitions.map(x => x.transitionName); } const ins = await R('GetInputList'), v = []; for (const i of ins?.inputs || []) { const a = await R('GetInputVolume', { inputName: i.inputName }); if (a) v.push({ n: i.inputName, v: a.inputVolumeMul, m: (await R('GetInputMute', { inputName: i.inputName }))?.inputMuted }); } obsState.inputs = v; }
    emit();
  } finally { busy = false; }
}
export const obsProvider = { start(e) { users++; subs.add(e); e({ ...obsState }); connect(); return () => { subs.delete(e); if (!--users) { clearTimeout(retry); ws?.close(); } }; } };
export const obsReset = () => { ws?.close(); if (users) setTimeout(connect, 300); };
export const obsOps = {
  'obs.live': () => req('ToggleStream'), 'obs.rec': () => req('ToggleRecord'), 'obs.pause': () => req('ToggleRecordPause'), 'obs.replay': () => req('ToggleReplayBuffer'), 'obs.save': () => req('SaveReplayBuffer'), 'obs.vcam': () => req('ToggleVirtualCam'), 'obs.vcamoff': () => ok ? req('StopVirtualCam').catch(() => {}) : null,
  'obs.scene': a => req('SetCurrentProgramScene', { sceneName: String(a.n) }), 'obs.item': a => req('SetSceneItemEnabled', { sceneName: obsState.scene, sceneItemId: +a.id, sceneItemEnabled: !!a.on }), 'obs.trans': a => req('SetCurrentSceneTransition', { transitionName: String(a.n) }), 'obs.vol': a => req('SetInputVolume', { inputName: String(a.n), inputVolumeMul: Math.max(0, Math.min(1, +a.v)) }), 'obs.mute': a => req('ToggleInputMute', { inputName: String(a.n) }),
};
