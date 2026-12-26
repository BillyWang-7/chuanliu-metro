// 素材只在更新时转码。常规发布和玩家离线运行均无需 sharp。
const sharp=require('sharp'),fs=require('node:fs'),vm=require('node:vm');
const logs=vm.runInNewContext(fs.readFileSync('js/changelog.js','utf8')+';CHANGELOG');
(async()=>{
 const names=new Set();
 for(const v of logs.filter(v=>v.compare)){
   const [from,...keys]=v.compare;
   for(const k of keys)for(const id of [from,v.version])names.add('assets/history/'+id+'-'+k);
 }
 for(const path of names){
   if(fs.existsSync(path+'.webp')&&fs.statSync(path+'.webp').mtimeMs>=fs.statSync(path+'.png').mtimeMs)continue;
   const hd=logs.some(v=>v.version.startsWith('0.')&&v.compare&&v.compare.slice(1).some(k=>[v.version,v.compare[0]].some(id=>path==='assets/history/'+id+'-'+k)));
   await sharp(path+'.png').resize({width:hd?1920:1280,withoutEnlargement:true}).webp({quality:hd?87:79,effort:5,smartSubsample:true}).toFile(path+'.webp');
 }
 if(!fs.existsSync('assets/yunqi.webp')||fs.statSync('assets/yunqi.png').mtimeMs>fs.statSync('assets/yunqi.webp').mtimeMs)await sharp('assets/yunqi.png').webp({quality:87,effort:5}).toFile('assets/yunqi.webp');
 console.log(names.size,'张对比图',Array.from(names).reduce((s,p)=>s+fs.statSync(p+'.webp').size,0),'字节');
})().catch(e=>{console.error(e);process.exitCode=1});
