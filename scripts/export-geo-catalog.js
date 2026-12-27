// Read only the approved public catalogue sources; no browser or network.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=process.argv[2],ctx=vm.createContext({window:{}});
for(const file of ['products.js','narrow.js','tile-catalog.js','duo-catalog.js','hardwood.js','product-names.js','display-name.js','tile-visibility.js']){
  vm.runInContext(fs.readFileSync(path.join(root,'maru-color',file),'utf8'),ctx,{timeout:5000,filename:file});
}
const data=vm.runInContext(`(()=>{
 const normalize=v=>String(v||'').normalize('NFKC').replace(/\\s/g,'').toLowerCase();
 const hidden=new Set((window.MaruTileVisibility?.hiddenSeries||[]).map(x=>x.map(normalize).join('|')));
 const stone=p=>p.brand==='네스트'&&p.base==='SPC';
 const woodBand=w=>w<=115?'115':w>=200?'200':w>=190?'190':'165';
 const hardBand=w=>w<150?100:w<=165?150:w>=220?220:w>=180&&w<=190?190:w;
 const tileBand=p=>{const [w,l]=p.size;return w===l?(w>=590&&w<=610?'sq600':w>=650&&w<=675?'sq650':w>=800&&w<=805?'sq800':w>=900?'sq900':'other'):w<=420&&l<1000?'rect300400':w>420&&w<500&&l<1000?'wide':w<500&&l>=1000?'rectlong':w>=500?'long':'other';};
 const dryBand=p=>stone(p)?'spc310':[89,100,163,190,325,390].includes(p.size[0])?'dry'+p.size[0]:'other';
 const rows=[];
 const add=(p,shape,band,size,brand,series)=>rows.push({id:String(p.id),name:window.maruDisplayName(p.id,p.name),brand,series,size,shape,band,availability:p.availability||''});
 for(const p of inventory){const [brand,series,w,l,,t=7.5]=lines[p.line];add(p,'wood',woodBand(w),[w,p.length||l,t],brand,series);}
 for(const p of window.MaruTileCatalog){if(hidden.has([p.brand,p.series].map(normalize).join('|')))continue;
   if(!p.dryOnly)add(p,'tile',tileBand(p),p.size,p.brand,p.series);
   if(stone(p)||p.base==='강화'&&['동화','한솔'].includes(p.brand))add(p,'dry',dryBand(p),p.size,p.brand,p.series);}
 for(const p of window.MaruHardwood)add(p,'hardwood','hw'+hardBand(p.size[0]),p.size,p.brand,p.series);
 return rows;
})()`,ctx,{timeout:5000});process.stdout.write(JSON.stringify(data));
