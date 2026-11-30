// Explicit report-only browser acceptance. Requires Playwright, PHP and
// Poppler (pdfinfo/pdftoppm). Outputs only synthetic fixtures to QA artifacts.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdtemp, rm, mkdir, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { chromium, firefox, webkit } from 'playwright';
import { encryptProject, hashSecret, randomSecret } from '../src/lib/crypto.js';
import { createPortableSave } from '../src/lib/versionHistory.js';
import { householdReport } from '../src/lib/householdReport.js';
import { personalReport } from '../src/lib/personalReport.js';
import { projectAt } from '../src/lib/projector.js';
const key='hausstand_svelte_v07_working_copy';
const date='2025-06-01';
const out=resolve(process.env.REPORT_QA_OUTPUT||'report-qa-output');
await mkdir(out,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const long='Ein außergewöhnlich langer Gegenstandsname '.repeat(6)+'東京';
function fixture(large=false){
  const people=Array.from({length:large?11:3},(_,i)=>({id:'p'+i,name:i===0?'Anna':i===1?'Ben':i===2?'Clara':i===3?'Änne 東京 '+('LangerName'.repeat(10)):'Person '+i}));
  const items=Array.from({length:large?55:1},(_,i)=>({id:'i'+i,name:i===0&&large?long:'Gegenstand '+i,tags:[]}));
  const events=[...people.map((p,i)=>({id:'join'+i,type:'person-added',personId:p.id,name:p.name,date:'2025-01-01',order:i+1})),
    ...items.map((item,i)=>({id:'purchase'+i,type:'item-added',itemId:item.id,name:item.name,date:'2025-01-02',order:i+1,initialValue:300+i,
      valuation:{type:'linear',durationYears:6,minimumValue:50},financialMode:'derived',purchaseContributionsCents:{p0:(300+i)*100},shares:{p0:1,p1:2,p2:.5,...(large?{p3:1,p10:1}:{})}})),
    {id:'archived',type:'person-deactivated',personId:'p1',date:'2025-03-01',order:1},
    {id:'future',type:'claim-settlement-recorded',date:'2026-01-01',order:1,debtorPersonId:'p2',creditorPersonId:'p0',amountCents:200,settlementKind:'paid'}];
  return {schemaVersion:1,appVersion:'0.7.0-svelte',currency:'EUR',community:{name:'Report QA'},people,items,events,drafts:[],
    lastSavedAt:'2025-01-02T09:00:00.000Z',versionHistory:{format:'portable-v1',entries:[]}};
}
const offline=await readFile('dist/hausstand-standalone.html');
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(offline);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/hausstand-standalone.html';
const freePort=async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;};
async function cutoff(page){
  if(!await page.locator('#time-travel-panel').count())await page.locator('.time-travel-toggle').click();
  await page.locator('#state-date').fill(date);
  assert.equal(await page.locator('#state-date').inputValue(),date);
  if(await page.locator('#time-travel-panel').isVisible())await page.locator('.time-travel-close').click();
  await page.locator('#time-travel-panel').waitFor({state:'hidden'});
}
async function inspect(file,tag,{landscape=false,minPages=1}={}){
  const target=join(out,tag+'.pdf');
  await file.saveAs(target);
  const data=await readFile(target);
  assert.ok(data.length>10000);
  assert.match(data.toString('latin1'),/^%PDF-1.4/);
  const info=execFileSync('pdfinfo',[target],{encoding:'utf8'});
  const count=Number(info.match(/^Pages:\s+(\d+)/m)[1]);assert.ok(count>=minPages,tag+' page count '+count);
  const geometry=execFileSync('pdfinfo',['-f','1','-l',String(count),target],{encoding:'utf8'});
  assert.equal(/841\.89\s+x\s+595\.28/.test(geometry),landscape,tag+' orientation');
  // Render every page, not just check a magic header. Poppler exits nonzero
  // on invalid PDF image streams. PPM pixel scan also rejects blank pages and
  // content drawn outside the page's intended margins.
  const prefix=join(out,tag);
  execFileSync('pdftoppm',['-r','48',target,prefix]);
  const images=(await readdir(out)).filter(n=>n.startsWith(tag+'-')&&n.endsWith('.ppm'));
  assert.equal(images.length,count);
  for(const name of images){
    const bytes=await readFile(join(out,name));
    const header=bytes.toString('ascii',0,60).match(/^P6\s+(\d+)\s+(\d+)\s+255\n/);
    assert.ok(header,name+' ppm header');
    const w=Number(header[1]),h=Number(header[2]),offset=header[0].length;
    assert.equal(bytes.length-offset,w*h*3);
    let ink=0,outside=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=offset+(y*w+x)*3;
      if(Math.min(bytes[p],bytes[p+1],bytes[p+2])<180){
        ink++;
        if(x<17||x>=w-17||y<6||y>=h-6)outside++;
      }
    }
    assert.ok(ink>w*h*.001,name+' blank page');
    assert.equal(outside,0,name+' content exceeds margins');
    await rm(join(out,name));
  }
  console.log(tag+': '+count+' pages rendered and margin-checked');
}
async function take(page,button,tag,expect){
  const download=page.waitForEvent('download',{timeout:90000});
  await button.click();
  const file=await download;
  assert.match(file.suggestedFilename(),new RegExp(date+'\\.pdf$'));
  await inspect(file,tag,expect);
}
async function local(browser,name,large,locale,width){
  const de=locale==='de-DE', context=await browser.newContext({locale,viewport:{width,height:812},acceptDownloads:true});
  try{
    const page=await context.newPage(), project=fixture(large);
    const saved=await createPortableSave(project,null);
    await page.goto(url);
    await page.evaluate(({key,saved})=>localStorage.setItem(key,JSON.stringify({project:saved,savedProject:saved,savedHistoryIds:[],dirty:false})),{key,saved});
    await page.reload();
    await page.locator('.overview-directory-grid').waitFor();
    await cutoff(page);
    const r=householdReport(saved,date,date);
    assert.equal(r.incomplete,false);
    assert.equal(r.activeTotals.remaining,projectAt(saved,date).totalValueCents);
    assert.ok(r.people.some(p=>p.id==='p1'&&!p.active));
    assert.ok(personalReport(saved,'p1',date).totals.remaining>0);
    const before=await page.evaluate(k=>localStorage.getItem(k),key);
    const tag=name+'-'+locale+(large?'-large':'');
    await take(page,page.getByRole('button',{name:de?'Bericht als PDF':'Report as PDF',exact:true}),tag+'-household',{landscape:large,minPages:large?5:2});
    await page.locator('[data-overview-person="p0"]').click();
    const report=page.locator('.personal-report');
    await report.waitFor();
    await take(page,report.getByRole('button',{name:de?'PDF herunterladen':'Download PDF',exact:true}),tag+'-person',{minPages:2});
    const popupPromise=page.waitForEvent('popup');
    await report.getByRole('button',{name:de?'Drucken / als PDF speichern':'Print / save as PDF',exact:true}).click();
    const popup=await popupPromise;
    await popup.locator('h1').waitFor();
    assert.equal(await popup.locator('h1').innerText(),de?'Persönliche Vermögens- und Zahlungsabrechnung':'Personal ownership and settlement statement');
    assert.ok((await popup.locator('body').innerText()).includes('Anna'));
    await popup.close();
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),before);
    console.log(tag+': local project unchanged; print view opened');
  }finally{await context.close();}
}
async function phpReadOnly(browser){
  const privateDir=await mkdtemp(join(tmpdir(),'reports-php-'));
  const port=await freePort(), endpoint='http://127.0.0.1:'+port+'/hausstand.php';
  const php=spawn('php',['-S','127.0.0.1:'+port,'-t','dist'],{env:{...process.env,HAUSSTAND_DATA_DIR:privateDir,HAUSSTAND_ADMIN_TOKEN:'qa-reports'},stdio:['ignore','ignore','ignore']});
  const context=await browser.newContext({locale:'de-DE',viewport:{width:375,height:812},acceptDownloads:true});
  try{
    let ready=false;
    for(let i=0;i<80;i++){try{ready=(await fetch(endpoint+'?api=config')).ok;if(ready)break;}catch{}await sleep(100);}
    assert.ok(ready);
    const id='hausstand-hauptdatei', password='report-qa-password', token=randomSecret();
    const saved=await createPortableSave(fixture(false),null);
    const created=await fetch(endpoint+'?api=create',{method:'POST',headers:{'Content-Type':'application/json','X-Hausstand-Admin':'qa-reports'},body:JSON.stringify({id,name:'Report QA',envelope:await encryptProject(saved,password,token),tokenHash:await hashSecret(token)})});
    assert.equal(created.status,200);
    const read=async()=>await(await fetch(endpoint+'?api=read&id='+id)).json();
    const before=await read();
    const page=await context.newPage(), writes=[];
    page.on('request',r=>{if(r.method()==='POST'&&/api=(save|checkout|checkin)/.test(r.url()))writes.push(r.url());});
    await page.goto(endpoint);
    await page.getByLabel('Passwort',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Anmelden',exact:true}).click();
    await page.locator('.overview-directory-grid').waitFor();
    assert.ok(await page.getByRole('button',{name:'Bearbeitung starten',exact:true}).isVisible());
    await cutoff(page);
    await take(page,page.getByRole('button',{name:'Bericht als PDF',exact:true}),'PHP-household',{minPages:2});
    await page.locator('[data-overview-person="p0"]').click();
    await take(page,page.getByRole('button',{name:'PDF herunterladen',exact:true}),'PHP-person',{minPages:2});
    const after=await read();
    assert.equal(after.revision,before.revision);
    assert.deepEqual(after.envelope,before.envelope);
    assert.deepEqual(writes,[]);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
    console.log('PHP read-only: both PDFs downloaded; no lease, save, or plaintext cache');
  }finally{await context.close();php.kill();await rm(privateDir,{recursive:true,force:true});}
}
try{
  const engines=process.env.REPORT_QA_CHROMIUM_ONLY?[['Chromium',chromium]]:[['Chromium',chromium],['Firefox',firefox],['WebKit',webkit]];
  for(const [name,engine] of engines){
    const browser=await engine.launch({headless:true});
    try{
      await local(browser,name,false,'en-GB',1280);
      await local(browser,name,name==='Chromium','de-DE',375);
      if(name==='Chromium')await phpReadOnly(browser);
    }finally{await browser.close();}
  }
}finally{await new Promise(r=>server.close(r));}
