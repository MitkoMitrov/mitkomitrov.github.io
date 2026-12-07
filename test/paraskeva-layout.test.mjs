import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createServer} from 'node:http';
import {access, mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname, join, resolve, sep} from 'node:path';
import {promisify} from 'node:util';
import {JSDOM} from 'jsdom';

const exec=promisify(execFile), dist=resolve('dist');
const widths=[320,375,768,1280,1920];
const routes=['/','/paraskeva/','/paraskeva/articles/'];
const types={'.html':'text/html','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg','.mp4':'video/mp4'};

async function findChrome(){
  const candidates=[process.env.CHROME_PATH,process.env.CHROME_BIN,...(process.platform==='win32'?[join(process.env.PROGRAMFILES||'C:/Program Files','Google/Chrome/Application/chrome.exe')]:['google-chrome','google-chrome-stable','chromium','chromium-browser'])].filter(Boolean);
  for(const candidate of candidates)try{await exec(candidate,['--version'],{timeout:5000});return candidate;}catch{}
}

test('Paraskeva and portfolio routes render without horizontal overflow in real Chrome',async t=>{
  const chrome=await findChrome();
  if(!chrome){assert.notEqual(process.env.GITHUB_ACTIONS,'true','CI requires Chrome');t.skip('Chrome is not installed locally');return;}
  const profile=await mkdtemp(join(tmpdir(),'paraskeva-layout-'));
  const harness=`<!doctype html><html><body><pre id="result">pending</pre><script>
  (async()=>{
    try {
      const cases=${JSON.stringify(routes)}.flatMap(route=>${JSON.stringify(widths)}.map(width=>({route,width})));
      const result=await Promise.all(cases.map(({route,width})=>new Promise((done,reject)=>{
        const frame=document.createElement('iframe');frame.width=width;frame.height=900;frame.style.border='0';
        frame.addEventListener('load',async()=>{
          try {
            const doc=frame.contentDocument;
            await doc.fonts.ready;
            const title=doc.querySelector('h1'),main=doc.querySelector('main');
            const first={route,width,viewport:frame.contentWindow.innerWidth,client:doc.documentElement.clientWidth,scroll:doc.documentElement.scrollWidth,title:!!title,main:!!main};
            if(route==='/paraskeva/'){
              const details=doc.querySelectorAll('.ps-scenario');
              details.forEach(el=>el.open=true);
              first.expandedScroll=doc.documentElement.scrollWidth;
              first.scenarios=details.length;
              const videos=[...doc.querySelectorAll('.ps-video video')];
              first.videosFit=videos.length===5&&videos.every(video=>{
                const r=video.getBoundingClientRect();
                return r.width>0&&r.height>0&&r.left>=0&&r.right<=first.client+1&&Math.abs(r.width/r.height-16/9)<.03;
              });
              first.ctaFits=[...doc.querySelectorAll('.ps-button')].every(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=first.client+1});
              details[1].querySelector('summary').click();
              first.detailsOperable=!details[1].open;
              const quiz=doc.querySelector('[data-ps-fit]');
              const steps=[...quiz.querySelectorAll('[data-fit-step]')],next=quiz.querySelector('[data-fit-next]');
              first.quizReady=quiz.dataset.fitReady==='true'&&next.disabled&&steps.filter(s=>!s.hidden).length===1;
              ['missed','complex','uncertain','different','replay'].forEach((value,i)=>{steps[i].querySelector('input[value="'+value+'"]').click();next.click();});
              const result=quiz.querySelector('[data-fit-result]');
              first.quizOperable=!result.hidden&&result.dataset.fitKind==='strong';
              first.needsVisible=result.querySelectorAll('[data-fit-reasons] .ps-fit-need-mark').length===9&&result.querySelector('[data-fit-identified-count]').textContent==='9';
              first.quizOverflow=doc.documentElement.scrollWidth;
              quiz.querySelector('[data-fit-restart]').click();
              first.quizReset=result.hidden&&next.disabled&&steps.filter(s=>!s.hidden).length===1;
            }
            done(first);
          }catch(error){reject(error)}
        },{once:true});
        frame.src=route;document.body.append(frame);
      })));
      document.getElementById('result').textContent=JSON.stringify(result);
    }catch(error){document.getElementById('result').textContent=JSON.stringify({error:String(error)})}
  })();
  </script></body></html>`;
  const server=createServer(async(req,res)=>{
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src 'self'; connect-src 'self'");
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(pathname==='/paraskeva-layout-test'){res.setHeader('Content-Type','text/html');res.end(harness);return;}
      const file=resolve(dist,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
      assert.ok(file.startsWith(dist+sep));await access(file);
      res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));
    }catch{res.statusCode=404;res.end('Not found');}
  });
  try{
    await new Promise((done,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',done)});
    const {port}=server.address();
    const {stdout}=await exec(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--disable-background-networking',`--user-data-dir=${profile}`,'--window-size=2000,1200','--virtual-time-budget=20000','--dump-dom',`http://127.0.0.1:${port}/paraskeva-layout-test`],{timeout:60000,maxBuffer:4*1024*1024});
    const raw=new JSDOM(stdout).window.document.querySelector('#result')?.textContent;
    assert.ok(raw&&raw!=='pending','Browser did not finish layout measurement');
    const result=JSON.parse(raw);assert.ok(Array.isArray(result),raw);
    assert.equal(result.length,routes.length*widths.length);
    for(const m of result){
      t.diagnostic(JSON.stringify(m));assert.equal(m.viewport,m.width);
      assert.ok(m.title&&m.main);
      assert.equal(m.scroll,m.client,`${m.route} overflow at ${m.width}px`);
      if(m.route==='/paraskeva/'){
        assert.equal(m.expandedScroll,m.client,`Expanded scenarios overflow at ${m.width}px`);
        assert.equal(m.scenarios,3);assert.ok(m.videosFit,'All five videos must fit at every tested width');assert.ok(m.ctaFits);assert.ok(m.detailsOperable);
        assert.ok(m.quizReady&&m.quizOperable&&m.quizReset&&m.needsVisible, 'Quiz controls and diagnostic icons must work in Chrome');
        assert.equal(m.quizOverflow,m.client,'Quiz results must not overflow');
      }
    }
  }finally{server.closeAllConnections();await new Promise(done=>server.close(done));await rm(profile,{recursive:true,force:true});}
});
