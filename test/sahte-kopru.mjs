// Windows köprüsünün sahtesi: hiçbir şey yapmaz, yalnızca neyin istendiğini yazar.
import { EventEmitter } from 'node:events'; export const bus = new EventEmitter(); bus.setMaxListeners(200); export const state = { ready: true, media: true, error: '' }; export const log = []; export const cevap = {};
export const call = async (c, a = {}) => { log.push([c, a]); const r = cevap[c]; return typeof r === 'function' ? r(a) : r ?? null; }; export const start = () => {}, stop = () => {}, watch = () => {}, setPing = () => {};
