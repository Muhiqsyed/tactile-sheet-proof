const fs=require('node:fs');
const html=fs.readFileSync('src/sheet.html','utf8');
const fixture=name=>JSON.stringify(JSON.parse(fs.readFileSync('fixtures/'+name+'.json')));
const script=[fs.readFileSync('src/geometry.js','utf8'),'const Samples={original:'+fixture('original')+',revision:'+fixture('revision')+'};',fs.readFileSync('src/ui.js','utf8')].join('\n');
fs.writeFileSync('index.html',html.replace('<!-- SCRIPT -->',()=>'<script>'+script+'</script>'));
