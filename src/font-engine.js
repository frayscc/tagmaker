import * as fontkit from 'fontkit';
import {gunzipSync} from 'fflate';
export const fontFiles={sans:'sans.ttf','sans-bold':'sans-bold.ttf',serif:'serif.ttf','serif-bold':'serif-bold.ttf',kai:'kai.ttf',chillkai:'chillkai.ttf.gz'};
export const fontKey=e=>e.font+(e.bold&&['sans','serif'].includes(e.font)?'-bold':'');
const cache=new Map(),pending=new Map();
export const getFont=key=>cache.get(key);
export async function loadFont(key){
  if(!pending.has(key))pending.set(key,fetch(`/fonts/${fontFiles[key]}`).then(r=>{if(!r.ok)throw Error('字体加载失败，请刷新后重试');return r.arrayBuffer();}).then(data=>{const bytes=decodeFont(data),font=fontkit.create(bytes);cache.set(key,font);return {font,bytes};}).catch(e=>{pending.delete(key);throw e;}));
  return pending.get(key);
}
export const loadFonts=()=>Promise.all(Object.keys(fontFiles).map(loadFont));
const decodeFont=data=>{const bytes=new Uint8Array(data);return bytes[0]===31&&bytes[1]===139?gunzipSync(bytes):bytes;};
export const parseFont=bytes=>fontkit.create(decodeFont(bytes));
// pdf-lib expects the older streaming subset API. Modern fontkit fixes compound
// glyph subsetting and returns encoded bytes directly instead.
export const pdfFontkit={create(bytes){const font=parseFont(bytes),original=font.createSubset.bind(font);font.createSubset=()=>{const subset=original();subset.encodeStream=()=>{const handlers={};queueMicrotask(()=>{try{handlers.data?.(subset.encode());handlers.end?.();}catch(e){handlers.error?.(e);}});const stream={on(event,callback){handlers[event]=callback;return stream;}};return stream;};return subset;};return font;}};
