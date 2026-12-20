const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site=path.join(root,'site');
const context={window:{}};
for(const name of ['atlas-data.js','catalogue-meta.js'])vm.runInNewContext(fs.readFileSync(path.join(site,name),'utf8'),context);
const posters=JSON.parse(JSON.stringify(context.window.ATLAS_PREVIEW_POSTERS));
const meta=JSON.parse(JSON.stringify(context.window.ATLAS_PREVIEW_META));
const {defaults,filter,related,normalize}=require(path.join(site,'atlas-engine.js'));
let checks=0;const check=(value,message)=>{assert(value,message);checks++};
check(posters.length===138&&new Set(posters.map(p=>p.id)).size===posters.length,'Poster completeness');
check(posters.some(p=>p.id==='hebb-learning'&&p.section==='Psicologia Strategica'),'Hebb in Psicologia Strategica');
const semmelweis=posters.find(p=>p.id==='riflesso-di-semmelweis');
check(semmelweis?.section==='Mente, esperienza e relazione'&&semmelweis.references.length===5&&filter(posters,{...defaults,animal:'Gufo',q:'Semmelweis'}).includes(semmelweis),'Riflesso di Semmelweis in Mente, esperienza e relazione');
assert.deepEqual(related(posters,semmelweis).map(x=>x.id),["dissonance","confirmation","consapevolezza-metacognitiva"]);
const fieldPoster=posters.find(p=>p.id==='teoria-del-campo');
check(fieldPoster?.section==='Mente, esperienza e relazione'&&fieldPoster.animals.includes('Toro')&&fieldPoster.authors.includes('Kurt Lewin')&&fieldPoster.references.length===2,'La teoria del campo in Mente, esperienza e relazione');
check(filter(posters,{...defaults,animal:'Toro',author:'Kurt Lewin',q:'contesto'}).includes(fieldPoster),'Find La teoria del campo by context, animal and author');
const gamePoster=posters.find(p=>p.id==='teoria-dei-giochi');
check(gamePoster?.section==='Psicologia Strategica'&&gamePoster.animals.includes('Orso')&&gamePoster.animals.includes('Gallo')&&gamePoster.references.length===2,'Teoria dei Giochi in Psicologia Strategica');
const ambiguityPoster=posters.find(p=>p.id==='ambiguity');
check(ambiguityPoster?.animal==='Bovino delle Highlands'&&ambiguityPoster.animals.length===1&&ambiguityPoster.animals[0]==='Bovino delle Highlands'&&!/pappagallo/i.test(ambiguityPoster.example),'Correct animal for ambiguity aversion');
check(!filter(posters,{...defaults,q:'gallo'}).some(p=>p.id==='ambiguity'),'Ambiguity is not a gallo search result');
const idsFor = q => filter(posters,{...defaults,q}).map(p=>p.id);
check(idsFor('gallo').includes('teoria-dei-giochi')&&idsFor('gallo').includes('false-consensus')&&!idsFor('gallo').includes('confirmation'),'Whole-word gallo search');
check(idsFor('pappagallo').includes('confirmation')&&!idsFor('pappagallo').includes('teoria-dei-giochi'),'Whole-word pappagallo search');
check(idsFor('orso gallo').length===1&&idsFor('orso gallo')[0]==='teoria-dei-giochi','Multiple whole words');
check(idsFor('GÀLLO').join(',')===idsFor('gallo').join(','),'Whole words accent and case normalization');
check(idsFor('gall').length===0,'No incomplete word matches');
check(idsFor('Bovino delle Highlands').includes('ambiguity'),'Correct bovine search');
const authorityPoster=posters.find(p=>p.id==='persuasion-authority');
check(authorityPoster?.animal==='Pellicano · Pinguini'&&authorityPoster.animals.includes('Pellicano')&&authorityPoster.animals.includes('Pinguino')&&!authorityPoster.animals.includes('Uccello')&&authorityPoster.example.includes('pellicano in camice'),'Correct animal for Authority');
check(filter(posters,{...defaults,animal:'Pellicano',q:'autorità'}).includes(authorityPoster),'Find Authority by pelican');
check(posters.find(p=>p.id==="groupthink")?.animal==="Pinguini"&&["Pinguino"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="groupthink")),"Reviewed animals: groupthink");
check(posters.find(p=>p.id==="false-consensus")?.animal==="Gallo · Galline · Capra · Anatra"&&["Gallo","Gallina","Capra","Anatra"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="false-consensus")),"Reviewed animals: false-consensus");
check(posters.find(p=>p.id==="probability-neglect")?.animal==="Elefante · Topolino"&&["Elefante","Topolino"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="probability-neglect")),"Reviewed animals: probability-neglect");
check(posters.find(p=>p.id==="attribution")?.animal==="Suricato · Capra"&&["Suricato","Capra"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="attribution")),"Reviewed animals: attribution");
check(posters.find(p=>p.id==="polarization")?.animal==="Cane · Asino · Capra · Zebra · Coniglio · Volpe · Orso · Cinghiale · Gufo · Scoiattolo"&&["Cane","Asino","Capra","Zebra","Coniglio","Volpe","Orso","Cinghiale","Gufo","Scoiattolo"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="polarization")),"Reviewed animals: polarization");
check(posters.find(p=>p.id==="affinity")?.animal==="Fenicotteri"&&["Fenicottero"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="affinity")),"Reviewed animals: affinity");
check(posters.find(p=>p.id==="bandwagon")?.animal==="Pecore"&&["Pecora"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="bandwagon")),"Reviewed animals: bandwagon");
check(posters.find(p=>p.id==="ulterior-motives")?.animal==="Maialino · Volpe"&&["Maialino","Volpe"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="ulterior-motives")),"Reviewed animals: ulterior-motives");
check(posters.find(p=>p.id==="lollapalooza")?.animal==="Cane · Pecore · Gufo · Pavone · Asino"&&["Cane","Pecora","Gufo","Pavone","Asino"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="lollapalooza")),"Reviewed animals: lollapalooza");
check(posters.find(p=>p.id==="flight-response")?.animal==="Gazzella · Leone"&&["Gazzella","Leone"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="flight-response")),"Reviewed animals: flight-response");
check(posters.find(p=>p.id==="fawn-response")?.animal==="Cane · Lupo"&&["Cane","Lupo"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="fawn-response")),"Reviewed animals: fawn-response");
check(posters.find(p=>p.id==="paradoxical-stratagem")?.animal==="Coyote · Orso · Procione · Cervo · Lepre"&&["Coyote","Orso","Procione","Cervo","Lepre"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="paradoxical-stratagem")),"Reviewed animals: paradoxical-stratagem");
check(posters.find(p=>p.id==="pareidolia")?.animal==="Uccello fantastico · Furetto"&&["Uccello fantastico","Furetto"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="pareidolia")),"Reviewed animals: pareidolia");
check(posters.find(p=>p.id==="persuasion-scarcity")?.animal==="Corvide · Pinguino"&&["Corvide","Pinguino"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="persuasion-scarcity")),"Reviewed animals: persuasion-scarcity");
check(posters.find(p=>p.id==="persuasion-contrast")?.animal==="Bulldog · Lepre · Volpe"&&["Bulldog","Cane","Lepre","Volpe"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="persuasion-contrast")),"Reviewed animals: persuasion-contrast");
check(posters.find(p=>p.id==="strategic-double-bind")?.animal==="Cane adulto · Cucciolo"&&["Cane","Cucciolo"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="strategic-double-bind")),"Reviewed animals: strategic-double-bind");
check(posters.find(p=>p.id==="continuing-bonds")?.animal==="Cane nudo messicano (tipo Xoloitzcuintle)"&&["Cane","Cane nudo","Xoloitzcuintle"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="continuing-bonds")),"Reviewed animals: continuing-bonds");
check(posters.find(p=>p.id==="interesse-individuale-bene-comune")?.animal==="Volpe · Lupo · Orso · Aquila · Cervo"&&["Volpe","Lupo","Orso","Aquila","Cervo"].every(animal=>filter(posters,{...defaults,animal}).some(p=>p.id==="interesse-individuale-bene-comune")),"Reviewed animals: interesse-individuale-bene-comune");
const painPoster=posters.find(p=>p.id==='gestione-del-dolore');
check(painPoster?.section==='Psicologia Strategica'&&painPoster.animal==='Elefante','Gestione del dolore in Psicologia Strategica');
check(filter(posters,{...defaults,section:painPoster.section,animal:'Elefante',author:'Giorgio Nardone',q:'perle'}).includes(painPoster),'Find Gestione del dolore by its metaphor and reference');
for(const [id,animal,word,author,title] of [
 ['definizione-dell-obiettivo','Volpe','porto','Giorgio Nardone','Problem solving strategico da tasca'],
 ['tentate-soluzioni-disfunzionali','Castoro','ponte','Claudette Portelli','Cambiare per conoscere']
]){
 const matches=filter(posters,{...defaults,section:'Psicologia Strategica',animal,author,q:word});
 check(matches.some(p=>p.id===id&&p.authors.includes('Giorgio Nardone')&&p.references.some(r=>r.label.includes(title))),'Poster strategico e riferimento '+id);
}
check(meta.themes.length===7&&meta.themes[0].slug==='limit-model','Seven sections; LIMIT first');
for(const theme of meta.themes)check(filter(posters,{...defaults,section:theme.title}).length===theme.count,theme.title);
for(const p of posters){
 check(filter(posters,{...defaults,q:p.name}).some(x=>x.id===p.id),'Search by title '+p.id);
 for(const image of [p.thumb,p.image,p.original,...p.variants.map(v=>v.image)])check(fs.existsSync(path.join(site,image)),'Poster/variant file '+image);
 check(p.references.every(r=>r.label&&r.citation&&/^https?:/.test(r.url)),'Reference data '+p.id);
 const links=related(posters,p);
 if(p.relatedIds?.length){
   check(p.relatedIds.length<=3 && new Set(p.relatedIds).size===p.relatedIds.length && !p.relatedIds.includes(p.id),'Unique editorial links '+p.id);
   assert.deepEqual(links.map(x=>x.id),p.relatedIds);
 }else{
   check(links.every(x=>x.id!==p.id&&x.section===p.section),'Related concepts '+p.id);
 }
}
check(filter(posters,{...defaults,q:'coccodrillo'}).some(p=>p.id==='truth-bias'),'Truth bias/crocodile');
check(filter(posters,{...defaults,q:'bradipo'}).some(p=>p.id==='normalcy-bias'),'Normalcy/sloth');
check(filter(posters,{...defaults,q:'LIMIT',author:'Tommaso Corona'}).length===7,'Combined filters');
check(filter(posters,{...defaults,status:'working'}).length===0,'Working state supported with no invented posters');
check(filter(posters,{...defaults,q:'zzzzzzzz'}).length===0,'Empty state');
check(normalize('VERITÀ · affinità')==='verita affinita','Accent normalization');
const alpha=filter(posters,{...defaults,sort:'name'});
check(alpha.every((p,i)=>!i||alpha[i-1].name.localeCompare(p.name,'it')<=0),'Alphabetical sorting');
check(!posters.find(p=>p.id==='continuing-bonds').bookUrl,'Continuing bonds attribution unchanged');
check(!posters.some(p=>['radical-constructivism','critical-constructivism','halo-ramirezi','sunk-cost-archive'].includes(p.id)),'Requested removals preserved');
const articleFiles=fs.readdirSync(path.join(site,'articoli'))
 .filter(name=>name.endsWith('.html')).map(name=>'articoli/'+name).sort();
assert.deepEqual(meta.articles.map(article=>article.url).sort(),articleFiles,'All articles appear in the catalogue');
checks++;
const source=fs.readFileSync(path.join(site,'site.js'),'utf8');
for(const prefix of ['/','/limite-relazione/']){
 for(const [file,hash,destination] of [['','#bias=truth-bias','atlante.html'],['index.html','#tema=bias-cognitivi','atlante.html'],['autore.html','#saggi','saggi.html']]){
  let target;const location={pathname:prefix+file,hash,search:'',href:'https://example.org'+prefix+file,replace:url=>target=url};
  vm.runInNewContext(source.slice(0,source.indexOf('})();')+5),{location,URL,URLSearchParams});
  check(new URL(target).pathname===prefix+destination,'Legacy route '+prefix+file+hash);
 }
}
console.log(JSON.stringify({checks,posters:posters.length,sections:meta.themes.length,articles:meta.articles.length,result:'PASS'},null,2));
