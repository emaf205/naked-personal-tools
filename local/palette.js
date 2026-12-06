'use strict';
function dominantColors(rgba, limit=8){
 const bins=new Map();let total=0;
 for(let i=0;i+3<rgba.length;i+=4){
  const [r,g,b,a]=[rgba[i],rgba[i+1],rgba[i+2],rgba[i+3]];
  if(a<128)continue;
  const key=(r>>5)<<6|(g>>5)<<3|(b>>5);
  let bin=bins.get(key);
  if(!bin){bin=[0,0,0,0,key];bins.set(key,bin)}
  bin[0]++;bin[1]+=r;bin[2]+=g;bin[3]+=b;total++;
 }
 const hex=n=>Math.round(n).toString(16).padStart(2,'0').toUpperCase();
 return [...bins.values()].sort((a,b)=>b[0]-a[0]||a[4]-b[4]).slice(0,limit).map(([n,r,g,b])=>({hex:'#'+hex(r/n)+hex(g/n)+hex(b/n),share:Number((100*n/total).toFixed(1))}));
}
(()=>{
 const $=id=>document.getElementById(id);
 let palette=[],current=null,generation=0;
 const text=message=>{$('status').textContent=message};
 const make=(tag,words)=>{const e=document.createElement(tag);if(words)e.textContent=words;return e};
 function show(colors){
  $('colors').replaceChildren(...colors.map(({hex,share})=>{
   const row=make('li'),chip=make('canvas');chip.className='swatch';chip.width=64;chip.height=40;chip.setAttribute('aria-hidden','true');
   const ctx=chip.getContext('2d');ctx.fillStyle=hex;ctx.fillRect(0,0,64,40);
   row.append(chip,make('strong',hex),make('span',share.toFixed(1)+'%'));return row;
  }));
 }
 async function load(url,name,blobUrl){
  const id=++generation,uri=blobUrl??url,img=new Image();
  $('results').hidden=true;palette=[];text('Lettura dell’immagine…');
  try{
   img.src=uri;await img.decode();
   if(id!==generation){if(blobUrl)URL.revokeObjectURL(blobUrl);return}
   const can=document.createElement('canvas'),scale=Math.min(1,180/Math.max(img.naturalWidth,img.naturalHeight));
   can.width=Math.max(1,Math.round(img.naturalWidth*scale));can.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const ctx=can.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,can.width,can.height);
   const colors=dominantColors(ctx.getImageData(0,0,can.width,can.height).data);
   if(!colors.length)throw Error('L’immagine non contiene pixel sufficientemente opachi.');
   if(current)URL.revokeObjectURL(current);
   current=blobUrl??null;palette=colors;$('image').src=uri;$('caption').textContent=name+' · '+img.naturalWidth+' × '+img.naturalHeight+' px';
   show(colors);$('results').hidden=false;text(colors.length+' colori estratti. Le percentuali sono stime sul campione.');
  }catch(e){if(blobUrl)URL.revokeObjectURL(blobUrl);if(id===generation)text(e.message?.includes('opachi')?e.message:'Impossibile leggere l’immagine. Prova con un PNG o un JPEG.')}
 }
 function accept(file){
  if(!file)return;
  if(file.size>32*1024*1024||!/^image\/(?:png|jpeg|gif|webp)$/.test(file.type)){text('Scegli un PNG, JPEG, GIF o WebP fino a 32 MB.');return}
  load(null,file.name,URL.createObjectURL(file));
 }
 $('file').onchange=e=>accept(e.target.files[0]);
 $('drop').addEventListener('dragover',e=>e.preventDefault());
 $('drop').addEventListener('drop',e=>{e.preventDefault();accept(e.dataTransfer?.files[0])});
 function exportFile(name,value,type){
  if(!palette.length)return;
  const a=make('a'),url=URL.createObjectURL(new Blob([value],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 $('css').onclick=()=>exportFile('naked-palette.css',':root {\n'+palette.map((p,i)=>'  --color-'+(i+1)+': '+p.hex+';').join('\n')+'\n}\n','text/css;charset=utf-8');
 $('json').onclick=()=>exportFile('naked-palette.json',JSON.stringify({colors:palette},null,2)+'\n','application/json');
 $('copy').onclick=async()=>{if(!palette.length)return;try{await navigator.clipboard.writeText(palette.map(x=>x.hex).join(' '));text('Colori copiati.')}catch{text('Copia non disponibile. Puoi esportare CSS o JSON.')}};
 const preload=new URL(location.href).searchParams.get('image');
 if(preload&&/^\/local-input\/[A-Za-z0-9_-]{32}$/.test(preload))load(preload,'File scelto nel Terminale');
})();