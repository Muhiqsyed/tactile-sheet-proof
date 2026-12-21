const test=require('node:test');const a=require('node:assert/strict');
const T=require('../src/geometry.js'), before=require('../fixtures/original.json'),after=require('../fixtures/revision.json');
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-9,x+' != '+y);
const sheet=(...marks)=>({width:50,height:50,marks});
const dot=(id,x,y,r=1)=>({id,a:[x,y],r});
test('interior crossing, collinear overlap and point degeneracy',()=>{
  near(T.nearest([0,0],[5,5],[0,5],[5,0]).distance,0);
  near(T.nearest([1,1],[4,1],[2,1],[6,1]).distance,0);
  near(T.nearest([3,4],[3,4],[0,0],[0,0]).distance,5);
});
test('parallel horizontal segments agree with independent interval oracle (1,296 cases)',()=>{
  for(let x=0;x<6;x++)for(let y=0;y<6;y++)for(let n=1;n<=6;n++)for(let m=1;m<=6;m++){
    const dx=Math.max(0,x-(y+m),y-(x+n));
    const expected=Math.hypot(dx,7);
    near(T.nearest([x,3],[x+n,3],[y,10],[y+m,10]).distance,expected);
    near(T.nearest([y+m,10],[y,10],[x+n,3],[x,3]).distance,expected);
  }
});
test('returned points can witness a perpendicular projection',()=>{
  const {distance,points}=T.nearest([4,2],[4,2],[0,0],[8,0]);
  near(distance,2);a.deepEqual(points,[[4,2],[4,0]]);
});
test('subtracts both mark radii; equality passes; signed overlap preserved',()=>{
  a.equal(T.audit(sheet(dot('a',15,15),dot('b',19,15)),2).length,0);
  near(T.audit(sheet(dot('a',15,15),dot('b',18.99,15)),2)[0].gap,1.99);
  near(T.audit(sheet(dot('a',15,15),dot('b',16,15)),2)[0].gap,-1);
});
test('sheet edges remain checked for grouped marks and outside material',()=>{
  const marks=[{...dot('left',0,25),group:'sample'},{...dot('right',51,25),group:'sample'}];
  const out=T.audit(sheet(...marks),2);
  a.deepEqual(out.map(x=>x.key),['edge:right:right','edge:left:left']);
  near(out[0].gap,-2);near(out[1].gap,-1);
});
test('only explicitly matching intentional groups skip the pair',()=>{
  const b={...dot('b',17,15),group:'symbol'};
  a.equal(T.audit(sheet({...dot('a',15,15),group:'symbol'},b),2).length,0);
  a.equal(T.audit(sheet(dot('a',15,15),b),2).length,1);
});
test('revision comparison tracks resolved, retained and introduced by stable identity',()=>{
  const original=sheet(dot('a',10,10),dot('b',13,10),dot('c',25,25),dot('d',49,25));
  const revision=sheet(dot('d',49,25),dot('a',10,10),dot('b',17,10),dot('c',1,20));
  const report=T.compare(original,revision,2);
  a.deepEqual(report.resolved.map(x=>x.key),['pair:a:b']);
  a.deepEqual(report.remaining.map(x=>x.key),['edge:d:right']);
  a.deepEqual(report.introduced.map(x=>x.key),['edge:c:left']);
});
test('sample resolves all four findings and contains only finite evidence coordinates',()=>{
  const report=T.compare(before,after,2);
  a.deepEqual([report.original.length,report.revision.length,report.resolved.length],[4,0,4]);
  a.ok(report.original.flatMap(x=>x.points.flat()).every(Number.isFinite));
});
test('rejects invalid input before calculation',()=>{
  a.throws(()=>T.audit(sheet(dot('a',1,2),dot('a',3,5)),2),/unique/);
  a.throws(()=>T.audit(sheet(dot('a','1',2)),2),/coordinates/);
  a.throws(()=>T.audit(sheet(dot('a',1,2)),0),/between/);
  a.throws(()=>T.audit({width:0,height:10,marks:[]},2),/width/);
  a.throws(()=>T.audit(sheet({id:'a',a:[1,2],r:1,b:[]}),2),/coordinates/);
});
