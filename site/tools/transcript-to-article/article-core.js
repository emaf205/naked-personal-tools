/* Deterministic editing. No network, models, or semantic rewriting. */
function normalizeTranscript(raw,{dedupe=true}={}){
 const lines=String(raw).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n');
 const clock=String.raw`(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?`;
 const cue=new RegExp('^\\s*'+clock+'\\s+-->\\s+'+clock+'(?:\\s+.*)?$');
 const stamp=new RegExp('^\\s*\\[?'+clock+'\\]?\\s*(?:(?:—|–|[-|])\\s*)?');
 const clockOnly=new RegExp('^\\s*\\[?'+clock+'\\]?\\s*$');
 const hasCues=lines.some(l=>cue.test(l));
 const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
 const decode=t=>t.replace(/&(amp|lt|gt|quot|apos|nbsp);/g,(_,k)=>entities[k]);
 const groups=[];let current=[],speaker='',timed=false,discard=false;
 function emit(){if(!current.length){speaker='';return}groups.push({speaker,timed,text:current.join(' ').replace(/[ \t]+/g,' ').trim()});current=[];speaker=''}
 for(let i=0;i<lines.length;i++){
  let line=lines[i].trim();if(/^WEBVTT(?:\s+.*)?$/.test(line)&&i<3)continue;
  if(hasCues&&/^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(line)){emit();discard=true;continue}
  if(!line){if(discard){discard=false;continue}emit();continue}
  if(discard)continue;
  if(hasCues&&cue.test(lines[i+1]||'')&&(/^\d+$/.test(line)||i===0||!lines[i-1].trim())){emit();continue}
  if(cue.test(line)||(clockOnly.test(line)&&(hasCues||/^\[/.test(line)))){emit();timed=true;continue}
  const embedded=line.match(stamp);
  if(embedded&&embedded[0].length&&(/^\s*\[/.test(line)||hasCues||/^\d\d:\d\d:\d\d/.test(line))){
   emit();timed=true;line=line.slice(embedded[0].length).trim();
  }
  const voice=line.match(/^<v(?:\.[^ >]+)?\s+([^>]+)>/i);
  const label=line.match(/^((?:speaker|oratore|relatore|docente|studente|interlocutore|partecipante|voce)(?:\s+\d{1,3})?)\s*:\s*/i);
  if(voice||label){
   const next=decode((voice||label)[1]).trim();
   if(speaker!==next){emit();speaker=next}
   line=line.slice((voice||label)[0].length);
  }
  if(hasCues||timed)line=line.replace(/<\/?(?:b|i|u|v|c|ruby|rt|lang)(?:[.\s][^>]*)?>|<\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3}>/gi,'');
  line=decode(line).trim();if(line)current.push(line);
 }
 emit();
 const clean=[];let last=null,count=0;
 const norm=w=>w.toLocaleLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');
 for(const g of groups){
  let words=g.text.split(/\s+/);
  if(dedupe&&g.timed&&last?.timed&&last.speaker===g.speaker){
   const n=Math.min(24,last.words.length,words.length);
   for(let j=n;j>0;j--){
    let same=true;for(let k=0;k<j;k++){const a=norm(last.words[last.words.length-j+k]),b=norm(words[k]);if(!a||a!==b){same=false;break}}
    if(same&&(j>=3||j===words.length&&j===last.words.length)){count+=j;words=words.slice(j);break}
   }
  }
  last={...g,words:g.text.split(/\s+/)};
  if(words.length)clean.push({...g,text:words.join(' ')});
 }
 return {groups:clean,removedRepeatedWords:count};
}
function articleFromText(raw,{title='',paragraphWords=85,keepSpeakers=true,dedupe=true}={}){
 const parsed=normalizeTranscript(raw,{dedupe});
 let body=[],buffer='',active='',wasTimed=false;
 let segmenter;try{segmenter=new Intl.Segmenter('it',{granularity:'sentence'})}catch{}
 const count=t=>t.trim().split(/\s+/).filter(Boolean).length;
 const flush=()=>{if(buffer.trim()){body.push((active?'**'+active.replace(/[\\*_]/g,'')+':** ':'')+buffer.trim());buffer=''}};
 for(const g of parsed.groups){
  const who=keepSpeakers?g.speaker:'';
  if(buffer&&(who!==active||!g.timed||!wasTimed))flush();
  active=who;wasTimed=g.timed;
  const sentences=segmenter?[...segmenter.segment(g.text)].map(x=>x.segment.trim()):g.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)??[g.text];
  for(const sentence of sentences){
   if(!sentence)continue;
   if(buffer&&count(buffer)+count(sentence)>paragraphWords)flush();
   buffer+=(buffer?' ':'')+sentence.trim();
  }
 }
 flush();
 if(!body.length)return {markdown:'',paragraphs:0,words:0,removedRepeatedWords:parsed.removedRepeatedWords};
 const heading=String(title).trim().replace(/\s+/g,' ').slice(0,160)||'Articolo da transcript';
 return {markdown:'# '+heading+'\n\n'+body.join('\n\n')+'\n',paragraphs:body.length,words:body.reduce((n,x)=>n+count(x),0),removedRepeatedWords:parsed.removedRepeatedWords};
}
function articleHTML(markdown){
 const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const inline=t=>esc(t).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>');
 const blocks=markdown.trim().split(/\n\s*\n/).filter(Boolean).map(block=>{
  const heading=block.match(/^(#{1,3})[ \t]+([^\n]+)$/);if(heading)return '<h'+heading[1].length+'>'+inline(heading[2])+'</h'+heading[1].length+'>';
  const lines=block.split('\n');if(lines.every(s=>/^[-*]\s/.test(s)))return '<ul>'+lines.map(s=>'<li>'+inline(s.slice(2))+'</li>').join('')+'</ul>';
  return '<p>'+inline(block).replace(/\n/g,'<br>')+'</p>';
 });
 return '<!doctype html>\n<html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Articolo</title><article>\n'+blocks.join('\n')+'\n</article></html>\n';
}
