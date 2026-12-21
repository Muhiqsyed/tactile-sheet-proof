'use strict';
const $=id=>document.getElementById(id);
const sampleText=doc=>JSON.stringify(doc,null,2);
const svgNS='http://www.w3.org/2000/svg';
let current=null,active=null;
function svg(tag,attrs){const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;}
function draw(target,doc,issue){
  target.setAttribute('viewBox',[-5,-5,doc.width+10,doc.height+10].join(' '));target.replaceChildren();
  target.append(svg('rect',{x:0,y:0,width:doc.width,height:doc.height,rx:1,fill:'#fdfaed',stroke:'#607562','stroke-width':.35}));
  for(let x=10;x<doc.width;x+=10)for(let y=10;y<doc.height;y+=10)target.append(svg('circle',{cx:x,cy:y,r:.35,fill:'#c2c9b1'}));
  const highlighted=new Set(issue?.marks??[]);
  for(const m of doc.marks) {
    const color=highlighted.has(m.id)?'#9a402a':'#274437';
    target.append(m.b?svg('line',{x1:m.a[0],y1:m.a[1],x2:m.b[0],y2:m.b[1],stroke:color,'stroke-linecap':'round','stroke-width':2*m.r}):
      svg('circle',{cx:m.a[0],cy:m.a[1],r:m.r,fill:color}));
  }
  if(issue){
    const [a,b]=issue.points;
    target.append(svg('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#aa552e','stroke-width':.6,'stroke-dasharray':'1 .6'}));
    for(const p of [a,b])target.append(svg('circle',{cx:p[0],cy:p[1],r:1.35,fill:'none',stroke:'#aa552e','stroke-width':.4}));
  }
}
const value=g=>g.toFixed(2)+' mm';
function drawProof(){
  if(!current)return;
  const report=current.report;
  const originalIssue=active?report.original.find(o=>o.key===active):null,revisionIssue=active?report.revision.find(o=>o.key===active):null;
  draw($('oSvg'),current.original,originalIssue);draw($('rSvg'),current.revision,revisionIssue);
  $('evidence').textContent=active?'Selected: '+(originalIssue??revisionIssue).marks.join(' / ')+'. Original: '+(originalIssue?value(originalIssue.gap):'no finding')+' · Revision: '+(revisionIssue?value(revisionIssue.gap):'no finding')+'.':'';
}
function run(){
  try{
    const original=JSON.parse($('original').value),revision=JSON.parse($('revision').value);
    const clearance=$('gap').valueAsNumber;
    const report=Tactile.compare(original,revision,clearance);
    current={original,revision,report}; active=null;
    $('error').textContent='';$('export').disabled=false;
    $('original-count').textContent=report.original.length+' clearance findings';
    $('revision-count').textContent=report.revision.length+' clearance findings';
    $('summary').textContent=report.resolved.length+' resolved · '+report.remaining.length+' remaining · '+report.introduced.length+' new';
    const issues=$('issues');issues.replaceChildren();
    for(const [kind,entries] of [['Remaining',report.remaining],['New',report.introduced],['Resolved',report.resolved]]){
      for(const item of entries){
        const button=document.createElement('button');
        button.type='button';button.className='issue-button';button.setAttribute('aria-pressed','false');
        button.textContent=kind+': '+item.marks.join(' / ')+' · '+value(item.gap);
        button.addEventListener('click',()=>{
          for(const x of issues.children)x.setAttribute('aria-pressed','false');
          button.setAttribute('aria-pressed','true');active=item.key;drawProof();
        });
        issues.append(button);
      }
    }
    if(!issues.childElementCount){const p=document.createElement('p');p.textContent='No finding falls below the selected clearance.';issues.append(p);}
    drawProof();
  }catch(e){$('error').textContent='Cannot compare: '+e.message+' Last valid proof stays visible.';$('export').disabled=true;}
}
function reload(){ $('gap').value='2';$('original').value=sampleText(Samples.original);$('revision').value=sampleText(Samples.original);run();}
$('load').addEventListener('click',()=>{$('revision').value=sampleText(Samples.revision);run();});
$('reset').addEventListener('click',reload);
$('run').addEventListener('click',run);
for(const f of ['original','revision','gap'])$(f).addEventListener('input',()=>{$('export').disabled=true;});
$('export').addEventListener('click',()=>{
  if(!current||$('export').disabled)return;
  const blob=new Blob([JSON.stringify({...current.report, originalSheet:current.original, revisedSheet:current.revision},null,2)+'\n'],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tactile-sheet-evidence.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
reload();
