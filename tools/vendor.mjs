// Only ship the renderer and its license. Resolve dependencies at build time, never from a CDN.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
function install(name,data){
  const file=new URL('../public/'+name,import.meta.url);
  if(!existsSync(file)||readFileSync(file,'utf8')!==data)writeFileSync(file,data);
}
const source=name=>readFileSync(new URL('../node_modules/three/'+name,import.meta.url),'utf8');
const notice='/*\n'+source('LICENSE')+'\n*/\n';
install('threeCore.js',notice+source('build/three.core.min.js'));
install('three.js',notice+source('build/three.module.min.js').replaceAll('./three.core.min.js','./threeCore.js'));
