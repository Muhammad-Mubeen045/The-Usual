import './score.mjs';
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
const pkg=(path,encoding='utf8')=>readFileSync(new URL('../node_modules/'+path,import.meta.url),encoding);
const base='@vladmandic/face-api/';
const license=path=>'/*\n'+pkg(path+'LICENSE')+'\n*/\n';
install('chess.js',license('chess.js/')+pkg('chess.js/dist/esm/chess.js').split('//# sourceMappingURL')[0]);
install('landmarks.js',license(base)+pkg(base+'dist/face-api.esm.js'));
const models={};
for(const name of ['tiny_face_detector','face_landmark_68_tiny']){
  const file=base+'model/'+name+'_model';
  models[name]=[JSON.parse(pkg(file+'-weights_manifest.json'))[0].weights,pkg(file+'.bin','base64')];
}
install('weights.js',license(base)+'export default '+JSON.stringify(models)+';\n');
