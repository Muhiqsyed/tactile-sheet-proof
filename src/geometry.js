'use strict';
const Tactile = (() => {
  const number = (v,min,max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
  function validate(doc) {
    if (!doc || !number(doc.width,10,500) || !number(doc.height,10,500)) throw Error('Sheet width and height must be between 10 and 500 mm.');
    if (!Array.isArray(doc.marks) || doc.marks.length < 1 || doc.marks.length > 250) throw Error('Provide 1 to 250 marks.');
    const ids = new Set();
    for (const m of doc.marks) {
      if (!m || typeof m.id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(m.id) || ids.has(m.id)) throw Error('Each mark needs a unique lowercase ID (letters, digits or hyphens).');
      ids.add(m.id);
      if (m.group !== undefined && (typeof m.group !== 'string' || !/^[a-z0-9-]{1,32}$/.test(m.group))) throw Error('Invalid group for ' + m.id + '.');
      const pt = p => Array.isArray(p) && p.length === 2 && number(p[0],-50,doc.width+50) && number(p[1],-50,doc.height+50);
      if (!number(m.r,0.1,10) || !pt(m.a) || (m.b !== undefined && !pt(m.b))) throw Error('Check coordinates and radius for ' + m.id + '.');
    }
    return doc;
  }
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  const dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
  const cross=(u,v)=>u[0]*v[1]-u[1]*v[0];
  const along=(p,d,t)=>[p[0]+t*d[0],p[1]+t*d[1]];
  function project(p,a,b) {
    const d=sub(b,a), l=dot(d,d);
    return l ? along(a,d,Math.min(1,Math.max(0,dot(sub(p,a),d)/l))) : [...a];
  }
  function nearest(a,b,c,d) {
    const u=sub(b,a),v=sub(d,c), w=sub(c,a), den=cross(u,v);
    if (den) {
      const t=cross(w,v)/den,s=cross(w,u)/den;
      if(t>=0&&t<=1&&s>=0&&s<=1) {const p=along(a,u,t);return {distance:0,points:[p,p]};}
    }
    const pairs=[[a,project(a,c,d)],[b,project(b,c,d)],[project(c,a,b),c],[project(d,a,b),d]];
    return pairs.map(points=>({points,distance:Math.hypot(...sub(...points))})).reduce((x,y)=>x.distance<=y.distance?x:y);
  }
  function audit(doc,clearance) {
    validate(doc);
    if(!number(clearance,0.1,20)) throw Error('Clearance must be between 0.1 and 20 mm.');
    const issues=[], marks=doc.marks, add=(key,marks,gap,points)=> {
      if(gap<clearance-1e-8) issues.push({key,marks,gap,points});
    };
    for (const [i,m] of marks.entries()) {
      const b=m.b||m.a;
      const edges=[
        ['left',p=>p[0],p=>[0,p[1]]],
        ['top',p=>p[1],p=>[p[0],0]],
        ['right',p=>doc.width-p[0],p=>[doc.width,p[1]]],
        ['bottom',p=>doc.height-p[1],p=>[p[0],doc.height]]
      ];
      for(const [side,dist,toEdge] of edges) {
        const p=dist(m.a)<=dist(b)?m.a:b;
        add('edge:'+m.id+':'+side,[m.id,side+' edge'],dist(p)-m.r,[p,toEdge(p)]);
      }
      for(const n of marks.slice(i+1)) {
        if(m.group && m.group===n.group) continue;
        const ref=[m.id,n.id].sort();
        const near=nearest(m.a,b,n.a,n.b||n.a);
        add('pair:'+ref.join(':'),ref,near.distance-m.r-n.r,near.points);
      }
    }
    return issues.sort((a,b)=>a.gap-b.gap || a.key.localeCompare(b.key));
  }
  function compare(before,after,clearance) {
    const original=audit(before,clearance), revision=audit(after,clearance);
    const x=new Set(original.map(o=>o.key)),y=new Set(revision.map(o=>o.key));
    return {clearanceMm:clearance, original, revision, resolved:original.filter(o=>!y.has(o.key)),
      introduced:revision.filter(o=>!x.has(o.key)), remaining:revision.filter(o=>x.has(o.key))};
  }
  return {validate,nearest,audit,compare};
})();
if(typeof module!=='undefined') module.exports=Tactile;
