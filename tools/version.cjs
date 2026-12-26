const fs=require('node:fs');
const src=fs.readFileSync('js/changelog.js','utf8');
const [v,name,entry]=require('node:vm').runInNewContext(src+';[APP_VERSION,APP_VERSION_NAME,CHANGELOG[0]]');
if(!/^0\.\d+\.\d+\.\d+$/.test(v)||v!==entry.version||name!==entry.name)throw Error('日志版本不一致');
const html=fs.readFileSync('index.html','utf8');
if(!html.includes('id="version-label">'+v+'<'))throw Error('首页版本不一致');
for(const [,f] of html.matchAll(/<script src="([^"]+)"/g))fs.accessSync(f);
console.log(v);

const logs=require('node:vm').runInNewContext(src+';CHANGELOG');
for(const item of logs.filter(x=>x.compare)){
  const [prev,...views]=item.compare;
  for(const key of views)for(const id of [prev,item.version])fs.accessSync('assets/history/'+id+'-'+key+'.webp');
}
