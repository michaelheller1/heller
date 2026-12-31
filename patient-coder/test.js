// End-to-end check with made-up patients: node test.js  (needs playwright; run build.sh first)
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-')),b=await chromium.launch(),p=await b.newPage();
const errs=[],reqs=[];p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(file|blob):/.test(r.url()))reqs.push(r.url())});
await p.goto('file://'+path.join(__dirname,'patient-coder.html'));
const dl=async(sel,name)=>{const[d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);const f=path.join(dir,name);await d.saveAs(f);return f};
const mk=async(js,name,arg)=>{const a=await p.evaluate(js,arg);const f=path.join(dir,name);fs.writeFileSync(f,Buffer.from(a));return f};
const rows=[['דוח מטופלים'],[],['מספר מטופל','ש. משפחה','ש.פרטי','ת"ז','תאריך לידה','טלפון','סכום','סיכום'],
[101,'כהן','דנה',12345678,31048,'050-1234567',250.5,'טופל'],[102,"ז'בוטינסקי \"ג'ו\" & בנו",'אבי','000000018','01/02/1990','',100,'שיחה עם אבי'],
[101,'כהן','דנה','012345678',31048,'',99,'ok'],[103,'לוי','נועה','000000000','','',5,''],[104,'מזרחי','גיל','000000000','','',6,''],['סה"כ','','','','','',460.5,'']];
const src=await mk(r=>{const ws=XLSX.utils.aoa_to_sheet(r);for(const a of['E4','E6'])ws[a].z='dd/mm/yyyy';const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'S');return Array.from(new Uint8Array(XLSX.write(wb,{type:'array',bookType:'xlsx'})))},'src.xlsx',rows);
await p.setInputFiles('#fileE',src);await p.waitForSelector('#cols tr');assert.equal(await p.inputValue('#hdr'),'3');
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT,fullPage:true});
await p.click('#run');assert.match(await p.textContent('#outMsg'),/6 שורות, 4 מטופלים[\s\S]*סיכום \(1 תאים\)/);assert(await p.isDisabled('#dlData'));
const key=await dl('#dlKey','key.json'),enc=await dl('#dlData','enc.xlsx');
const read=f=>p.evaluate(a=>{const w=XLSX.read(new Uint8Array(a),{type:'array'});return XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]],{header:1,defval:''})},[...fs.readFileSync(f)]);
const e=await read(enc);console.table(e);
assert.deepEqual(e[1].slice(0,4),e[3].slice(0,4));assert.equal(e[1][4],1985);assert.equal(e[2][4],1990);assert(!e[0].includes('טלפון'));assert.equal(e[6][0],'סה"כ');assert.equal(new Set(e.slice(1,6).map(r=>r[0])).size,4);
assert(!/כהן|דנה|12345678|050/.test(JSON.stringify(e)));
// second run with the key keeps codes; CSV in windows-1255
const csv=path.join(dir,'b.csv');fs.writeFileSync(csv,Buffer.from([...'מספר מטופל,ש. משפחה,ש.פרטי,ת"ז,סכום\r\n101,כהן,דנה,012345678,7\r\n200,פרץ,רון,000000026,8\r\n'].map(c=>{const n=c.charCodeAt(0);return n>=0x5d0&&n<=0x5ea?n-0x5d0+0xe0:n})));
await p.setInputFiles('#keyE',key);await p.waitForSelector('#keyEMsg .ok');await p.setInputFiles('#fileE',csv);await p.waitForFunction(()=>/2 שורות/.test(document.querySelector('#fileEMsg').textContent));
await p.click('#run');const key2=await dl('#dlKey','key2.json'),e2=await read(await dl('#dlData','enc2.xlsx'));console.table(e2);
assert.deepEqual(e2[1].slice(0,4),e[1].slice(0,4));assert.notEqual(e2[2][0],e[1][0]);assert.equal(e2[1][4],7);
// restore
await p.click('#tabD');await p.setInputFiles('#keyD',key2);await p.waitForSelector('#keyDMsg .ok');
await p.setInputFiles('#fileD',enc);const r=await read(await dl('#runD','dec.xlsx'));console.table(r);
assert.deepEqual(r[2].slice(0,4),['102',rows[4][1],'אבי','000000018']);assert.deepEqual(r[1].slice(0,4),['101','כהן','דנה','012345678']);assert.equal(r[6][6-1],460.5);
const c2=path.join(dir,'o.csv');fs.writeFileSync(c2,`a,b\n${e[2][1]},"x, ${e[2][1]}"\n`);await p.setInputFiles('#fileD',c2);
const q=rows[4][1].replace(/"/g,'""');assert.equal(fs.readFileSync(await dl('#runD','o2.csv'),'utf8'),`\ufeffa,b\n"${q}","x, ${q}"\n`);
await p.fill('#txt',`המטופל ${e[1][2]} ${e[1][1]}, PN-ZZZ-00001`);await p.click('#runT');assert.equal(await p.inputValue('#txt'),'המטופל דנה כהן, PN-ZZZ-00001');assert.match(await p.textContent('#outT'),/לא נמצאו במפתח/);
// real export layout
const H="סוג רשומה|מספר מטופל|ש.משפחה|ש.פרטי|ת''ז|שעות בשבוע|שם ועדה|התחלת הזמנה|סיום הזמנה|הועבר מטרום|הזמנת טרום קודמת|הגבלת פוליסה|האם קיים שיבוץ|האם קיים יומן קלוט|סניף|פרטי הפנייה|מס גורם מפנה|שם גורם מפנה|מס תת.גורם מפנה|שם תת.גורם מפנה|מס מזמין|שם מזמין|תיאור|קוד סיבת סיום|תיאור סיבת סיום|תיאור תת סיבת סיום|עובד זר|בן משפחה".split('|');
const row=(n,l,f,id,fam)=>['הזמנה',n,l,f,id,20,'ועדה א',45000,45100,'לא','','','כן','כן','חיפה','טקסט חופשי',7,'קופה',8,'מחוז',55,'רות גל','תיאור',3,'סיום','תת','לא',fam];
const real=await mk(r=>{const ws=XLSX.utils.aoa_to_sheet(r);for(const a of['H2','I2','H3','I3'])ws[a].z='dd/mm/yyyy';const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'S');return Array.from(new Uint8Array(XLSX.write(wb,{type:'array',bookType:'xlsx'})))},'real.xlsx',[H,row(900,'כהן','דנה',12345678,'משה כהן'),row(901,'לוי','נועה','000000026','')]);
await p.reload();await p.setInputFiles('#fileE',real);await p.waitForSelector('#cols tr');
if(process.env.SHOT)await p.screenshot({path:process.env.SHOT,fullPage:true});
const acts=await p.$$eval('#cols tr',t=>t.map(r=>[r.cells[0].textContent,r.querySelector('select').value]));console.log(acts.map(a=>a.join('=')).join(' | '));
assert.deepEqual(acts.filter(a=>a[1]!=='keep').map(a=>a[1]),['PN','LN','FN','ID','drop','OT','OT','OT']);
await p.click('#run');console.log(await p.textContent('#outMsg'));const k3=await dl('#dlKey','key3.json'),x3=await dl('#dlData','enc3.xlsx'),e3=await read(x3);console.log(e3);
assert.equal(e3[0].length,27);assert(!/כהן|דנה|לוי|נועה|רות|משה|12345678/.test(JSON.stringify(e3)));assert.equal(e3[1][7],45000);
const i=e3[0].indexOf('שם מזמין');assert.equal(e3[1][i],e3[2][i]);
// Excel variants seen in real exports
const vary=(name,js)=>mk(js,name);
const H5=['מספר מטופל','ש.משפחה','ש.פרטי',"ת''ז",'שעות'];
const put=`const ws=XLSX.utils.aoa_to_sheet([${JSON.stringify(H5)},[900,'כהן','דנה',12345678,20],[901,'לוי','נועה','000000026',10]]);const wb=XLSX.utils.book_new();const out=t=>Array.from(new Uint8Array(XLSX.write(wb,{type:'array',bookType:t})));`;
const variants={'huge.xlsx':"ws['!ref']='A1:XFD1048576';XLSX.utils.book_append_sheet(wb,ws,'S');const z=await JSZip.loadAsync(new Uint8Array((ws['!ref']='A1:E3',out('xlsx'))));const n='xl/worksheets/sheet1.xml';z.file(n,(await z.file(n).async('string')).replace(/<dimension ref=\"[^\"]+\"/,'<dimension ref=\"A1:XFD1048576\"'));return Array.from(await z.generateAsync({type:'uint8array'}))",
'emptyfirst.xlsx':"XLSX.utils.book_append_sheet(wb,{},'ריק');XLSX.utils.book_append_sheet(wb,ws,'S');return out('xlsx')",
'far.xlsx':"ws.A1048576={t:'s',v:' '};ws['!ref']='A1:E1048576';XLSX.utils.book_append_sheet(wb,ws,'S');return out('xlsx')",
'old.xls':"XLSX.utils.book_append_sheet(wb,ws,'S');return out('biff8')",'BIN.XLSB':"XLSX.utils.book_append_sheet(wb,ws,'S');return out('xlsb')"};
for(const[n,js]of Object.entries(variants)){const f=await vary(n,`(async()=>{${put}${js}})()`);await p.reload();await p.setInputFiles('#fileE',f);
 await p.waitForFunction(()=>/2 שורות נתונים. ארבעת/.test(document.querySelector('#fileEMsg').textContent),null,{timeout:10000}).catch(()=>{throw Error('variant '+n)});
 await p.click('#run');assert.match(await p.textContent('#outMsg'),/2 שורות, 2 מטופלים/,n)}
const locked=await mk(()=>{const c=XLSX.CFB.utils.cfb_new();for(const n of['EncryptionInfo','EncryptedPackage'])XLSX.CFB.utils.cfb_add(c,'/'+n,new Uint8Array(64).fill(4));return Array.from(XLSX.CFB.write(c,{type:'array'}))},'locked.xlsx');
await p.setInputFiles('#fileE',locked);await p.waitForSelector('#fileEMsg .err');console.log(await p.textContent('#fileEMsg'));
// files chosen in the wrong box
await p.reload();if(process.env.SHOT)await p.screenshot({path:process.env.SHOT.replace('.png','0.png'),fullPage:true});
await p.setInputFiles('#keyE',real);await p.waitForSelector('#cols tr');assert.equal(await p.locator('#keyEMsg .err').count(),0);
await p.setInputFiles('#fileE',k3);await p.waitForSelector('#keyEMsg .ok');
await p.click('#tabD');await p.setInputFiles('#keyD',x3);await p.waitForSelector('#keyDMsg .warn');assert.equal(await p.$eval('#fileD',e=>e.files.length),1);
await p.setInputFiles('#keyD',k3);await p.waitForSelector('#keyDMsg .ok');await dl('#runD','swap.xlsx');
// drag and drop
await p.reload();await p.evaluate(a=>{const d=new DataTransfer();d.items.add(new File([new Uint8Array(a)],'x.xlsx'));dispatchEvent(new DragEvent('drop',{dataTransfer:d,cancelable:true}))},[...fs.readFileSync(real)]);await p.waitForSelector('#cols tr');assert.equal(await p.locator('#boot').count(),0);
// Office files with formulas, styles and a chart, restored in place
require('child_process').execFileSync('python3',['-c',`
import sys,openpyxl,docx
from openpyxl.styles import Font
from openpyxl.chart import BarChart,Reference
d,ln=sys.argv[1:]
w=openpyxl.Workbook();s=w.active;s['A1']=ln;s['A1'].font=Font(bold=True);s['B1']=5;s['C1']='=IF(A1="'+ln+'",B1*2,0)'
c=BarChart();c.title=ln;c.add_data(Reference(s,min_col=2,min_row=1));s.add_chart(c,'E1');w.save(d+'/a.xlsx')
x=docx.Document();x.add_paragraph('q '+ln);p=x.add_paragraph(ln[:5]);p.add_run(ln[5:]);x.save(d+'/a.docx')`,dir,e3[1][2]]);
await p.click('#tabD');await p.setInputFiles('#keyD',k3);await p.waitForSelector('#keyDMsg .ok');
await p.setInputFiles('#fileD',path.join(dir,'a.xlsx'));await dl('#runD','ra.xlsx');
await p.setInputFiles('#fileD',path.join(dir,'a.docx'));await dl('#runD','ra.docx');assert.match(await p.textContent('#outD'),/1 קודים נשארו/);
console.log(require('child_process').execFileSync('python3',['-c',`
import sys,openpyxl,docx,zipfile
d=sys.argv[1];s=openpyxl.load_workbook(d+'/ra.xlsx').active
assert s['A1'].value=='כהן' and s['A1'].font.b and s['C1'].value=='=IF(A1="כהן",B1*2,0)',s['C1'].value
assert 'כהן' in zipfile.ZipFile(d+'/ra.xlsx').read('xl/charts/chart1.xml').decode()
assert docx.Document(d+'/ra.docx').paragraphs[0].text=='q כהן';print('office ok')`,dir]).toString());
assert.deepEqual(errs,[]);assert.deepEqual(reqs,[]);await b.close();console.log('OK',dir)})().catch(e=>{console.error(e);process.exit(1)});
