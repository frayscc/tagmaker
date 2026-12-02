import {stat,readdir,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {fontFiles} from '../src/font-engine.js';
const output=new URL('../dist/',import.meta.url);
await access(new URL('index.html',output));
for(const name of Object.values(fontFiles))await access(new URL(`fonts/${name}`,output));
for(const license of ['OFL-ChillKai.txt','OFL-LXGWWenKai.txt','OFL-NotoSansSC.txt','OFL-NotoSerifSC.txt'])await access(new URL(`fonts/${license}`,output));
let count=0;
async function check(directory){for(const entry of await readdir(directory,{withFileTypes:true})){const path=new URL(entry.name+(entry.isDirectory()?'/':''),directory);if(entry.isDirectory())await check(path);else{const file=await stat(path);if(file.size>25*1024*1024)throw Error(`Static asset exceeds 25 MiB: ${fileURLToPath(path)}`);count++;}}}
await check(output);
console.log(`Cloudflare assets verified: ${count} files, required fonts/licenses present, each file <= 25 MiB.`);
