'use strict';
const $=id=>document.getElementById(id);
const limit=3*1024*1024;
const status=message=>{$('status').textContent=message};
let generated='';
function sync(){const available=Boolean($('output').value.trim());for(const id of ['copy','md','html'])$(id).disabled=!available}
function render(){
 const raw=$('source').value;
 if(!raw.trim()){status('Incolla un transcript o apri un file.');$('source').focus();return}
 if(raw.length>limit){status('Il transcript supera il limite di 3 MB. Dividilo in due parti.');return}
 if($('output').value&&$('output').value!==generated&&!window.confirm('Sostituire le modifiche nella bozza?'))return;
 const result=articleFromText(raw,{title:$('title').value,paragraphWords:Number($('length').value),keepSpeakers:$('speakers').checked,dedupe:$('dedupe').checked});
 if(!result.markdown){status('Nel file non ho trovato testo da trasformare.');return}
 $('output').value=generated=result.markdown;
 $('stats').textContent=result.paragraphs+' paragrafi · '+result.words+' parole'+(result.removedRepeatedWords?' · '+result.removedRepeatedWords+' parole ripetute rimosse':'');
 sync();status('Bozza pronta. Puoi modificarla prima di esportare.');$('output').focus();
}
$('generate').onclick=render;$('output').addEventListener('input',sync);
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!/\.(txt|srt|vtt)$/i.test(f.name)||f.size>limit){status('Scegli un file TXT, SRT o VTT fino a 3 MB.');return}try{$('source').value=await f.text();status('Transcript aperto. Premi «Crea la bozza».')}catch{status('File non leggibile.')}};
$('sample').onclick=()=>{if($('source').value.trim()&&!window.confirm('Sostituire il transcript con il testo di esempio?'))return;$('source').value='1\n00:00:01,000 --> 00:00:04,000\nOggi vediamo come\n\n2\n00:00:04,000 --> 00:00:07,000\nOggi vediamo come esportare da SketchUp.\n\n3\n00:00:08,000 --> 00:00:12,000\nManteniamo sempre una copia della vista originale.';$('title').value='Esportare una vista da SketchUp';render()};
function download(ext,data,type){
 if(!data.trim())return;
 const heading=$('output').value.match(/^#\s+(.+)$/m)?.[1]??'articolo';
 const name=heading.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||'articolo';
 const blob=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=blob;a.download=name+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blob),1500);
}
$('md').onclick=()=>download('md',$('output').value,'text/markdown;charset=utf-8');
$('html').onclick=()=>download('html',articleHTML($('output').value),'text/html;charset=utf-8');
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('output').value);status('Articolo copiato.')}catch{$('output').focus();$('output').select();status('Testo selezionato. Usa Copia dal browser.')}};
