'use strict';
const $=id=>document.getElementById(id);
let sections=[],passages=[],draft='',dirty=false;
const limit=3*1024*1024;
const text=message=>{$('status').textContent=message};
const make=(tag,words)=>{const e=document.createElement(tag);if(words)e.textContent=words;return e};
function preview(){
 draft=composeArticle({title:$('title').value,lead:$('lead').value,sections,closing:$('closing').value});
 const article=new DOMParser().parseFromString(articleHTML(draft),'text/html').querySelector('article');
 $('preview').replaceChildren(...article.childNodes);
}
function change(){dirty=true;preview()}
function renderSections(focus){
 $('sections').replaceChildren(...sections.map((s,i)=>{
  const field=make('fieldset');field.className='section-edit';
  field.append(make('legend','Sezione '+(i+1)));
  const label=make('label','Titolo della sezione'),heading=make('input');heading.type='text';heading.value=s.heading;heading.maxLength=160;
  heading.oninput=()=>{s.heading=heading.value;change()};label.append(heading);field.append(label);
  const pl=make('label','Passaggio'),body=make('textarea');body.rows=5;body.value=s.body;
  body.oninput=()=>{s.body=body.value;change()};pl.append(body);field.append(pl);
  const actions=make('div');actions.className='actions';
  for(const [delta,caption] of [[-1,'Sposta su'],[1,'Sposta giù']]){
   const b=make('button',caption);b.type='button';b.disabled=i+delta<0||i+delta>=sections.length;
   b.setAttribute('aria-label',caption+' la sezione '+(i+1));
   b.onclick=()=>{[sections[i],sections[i+delta]]=[sections[i+delta],sections[i]];renderSections(i+delta);change()};actions.append(b);
  }
  const b=make('button','Togli');b.type='button';b.setAttribute('aria-label','Togli la sezione '+(i+1));b.onclick=()=>{sections.splice(i,1);renderSections(Math.min(i,sections.length-1));change();if(!sections.length)$('add-section').focus()};actions.append(b);field.append(actions);
  return field;
 }));
 if(Number.isInteger(focus)&&focus>=0)$('sections').children[focus]?.querySelector('input').focus();
}
function showPassage(){
 $('passage-text').textContent=passages[Number($('passage').value)]??'';
 $('add-passage').disabled=!passages.length;
}
function render(){
 const raw=$('source').value;
 if(!raw.trim()){text('Incolla un transcript o apri un file.');$('source').focus();return}
 if(raw.length>limit){text('Il transcript supera il limite di 3 MB. Dividilo in due parti.');return}
 if(dirty&&!window.confirm('Sostituire le modifiche apportate all’articolo?'))return;
 const plan=proposeArticle(raw,{paragraphWords:70});
 if(!plan.lead){text('Nel file non ho trovato testo da trasformare.');return}
 sections=plan.sections;passages=plan.passages;dirty=false;
 $('lead').value=plan.lead;$('closing').value=plan.closing;
 $('passage').replaceChildren(...passages.map((s,i)=>{const o=make('option','Passaggio '+(i+1)+' · '+s.replace(/\s+/g,' ').slice(0,49));o.value=String(i);return o}));
 showPassage();renderSections();$('montage').hidden=false;$('source-panel').open=false;
 preview();$('edit-title').focus();text('Bozza montata. Rivedi titoli e ordine, poi esporta.');
}
$('generate').onclick=render;$('passage').onchange=showPassage;
for(const k of ['title','lead','closing'])$(k).oninput=change;
$('add-section').onclick=()=>{sections.push({heading:'',body:''});renderSections(sections.length-1);change()};
$('add-passage').onclick=()=>{const body=passages[Number($('passage').value)];if(!body)return;sections.push({heading:'',body});renderSections(sections.length-1);change()};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!/\.(txt|srt|vtt)$/i.test(f.name)||f.size>limit){text('Scegli un file TXT, SRT o VTT fino a 3 MB.');return}try{$('source').value=await f.text();text('Transcript aperto. Premi «Monta la bozza».')}catch{text('File non leggibile.')}};
$('sample').onclick=()=>{
 if(dirty&&!window.confirm('Sostituire l’articolo con l’esempio?'))return;
 dirty=false;$('title').value='Come controllare una pianta prima di presentarla';
 $('source').value='Una pianta è utile solo se puoi confrontarla con l’originale. Prima di aprire il programma di fotoritocco, salva una copia della vista che userai come riferimento.\n\nEsporta la vista alla stessa scala. In questo modo puoi sovrapporla all’originale e vedere subito se i due disegni coincidono.\n\nPer esempio, confronta le aperture prima di cambiare i colori. Se una porta si sposta, non è un problema di stile: è un errore da correggere.\n\nSegna ciò che non riesci a verificare. Una pianta leggibile è più utile di una pianta spettacolare che non puoi controllare.';
 render();
};
function download(ext,data,type){
 if(!draft.trim())return;
 const heading=$('title').value.trim()||'articolo';const name=heading.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||'articolo';
 const blob=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=blob;a.download=name+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blob),1500);
}
$('md').onclick=()=>download('md',draft,'text/markdown;charset=utf-8');
$('html').onclick=()=>{
 const styled=articleHTML(draft).replace('<article>','<style>body{margin:0 auto;max-width:42rem;padding:1.5rem;font:1.14rem/1.65 Georgia,serif;color:#151515}h1{font-size:2.2rem;line-height:1.12}h2{font-size:1.35rem;margin-top:1.5rem}h1+p{font-size:1.25rem}article{overflow-wrap:anywhere}</style><article>');
 download('html',styled,'text/html;charset=utf-8');
};
$('copy').onclick=async()=>{if(!draft)return;try{await navigator.clipboard.writeText(draft);text('Articolo copiato.')}catch{text('Copia non disponibile. Puoi scaricare il file Markdown.')}};
