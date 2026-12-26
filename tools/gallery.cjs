const fs=require('node:fs'),vm=require('node:vm');
const logs=vm.runInNewContext(fs.readFileSync('js/changelog.js','utf8')+';CHANGELOG');
const files=new Set(),included=[];
const budget=Number(process.env.GALLERY_BYTES||16*1024*1024);
let bytes=0;
for(const log of logs.filter(item=>item.compare)){
 const [prev,...keys]=log.compare;
 const group=new Set();
 for(const key of keys)for(const version of [log.version,prev]){
   const path='assets/history/'+version+'-'+key+'.webp';
   if(!files.has(path))group.add(path);
 }
 const size=[...group].reduce((n,path)=>n+fs.statSync(path).size,0);
 if(bytes+size>budget){
   if(!included.length)throw Error('最新一组对比超过图库预算，请重新压缩');
   break;
 }
 bytes+=size;included.push(log.version);
 for(const path of group)files.add(path);
}
console.log(JSON.stringify({files:[...files],included,bytes}));
