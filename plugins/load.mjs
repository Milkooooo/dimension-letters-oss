import {readFile} from 'node:fs/promises';
import {validatePlugins} from './registry.mjs';
export async function loadPlugins(file){
 if(!file)return validatePlugins({schema:1,plugins:[]});
 const data=await readFile(file);
 if(data.length>128*1024)throw Error('Plugin manifest too large');
 return validatePlugins(JSON.parse(data.toString('utf8')));
}
