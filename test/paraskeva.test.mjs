import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, mkdtemp, mkdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {JSDOM} from 'jsdom';
import {articleSchema, articlesForProject, mergeCatalogue} from '../src/lib/article-model.mjs';
import {readPublishedArticles} from '../scripts/article-metadata.mjs';
import {articles as external} from '../src/data/articles.mjs';
import {prepareCms} from '../scripts/prepare-cms.mjs';

const html = async path => new JSDOM(await readFile('dist'+path,'utf8'),{url:'https://mitko.mk'+path.replace(/index\.html$/,'')}).window.document;
test('Paraskeva is prominently featured on the portfolio and project index, with dedicated routes',async()=>{
  const home=await html('/index.html'),work=await html('/work/index.html'),page=await html('/paraskeva/index.html');
  assert.equal(home.querySelector('nav[aria-label="Primary navigation"] a').getAttribute('href'),'/paraskeva/');
  assert.equal(home.querySelector('#paraskeva a').getAttribute('href'),'/paraskeva/');
  assert.equal(home.querySelector('main > section:nth-child(2)').id,'paraskeva');
  assert.equal(work.querySelector('.case-list article').dataset.projectId,'paraskeva');
  assert.equal(page.querySelector('link[rel="canonical"]').href,'https://mitko.mk/paraskeva/');
  assert.equal(page.querySelectorAll('h1').length,1);
  assert.ok(page.querySelector('nav[aria-label="Paraskeva navigation"]'));
  for(const id of ['capabilities','architecture','scenarios','articles']) assert.ok(page.getElementById(id));
  assert.equal(page.querySelectorAll('details.ps-scenario').length,3);
  assert.ok([...page.querySelectorAll('.ps-button')].some(a=>a.getAttribute('href').startsWith('mailto:')));
  assert.match(page.querySelector('.ps-proof-note').textContent,/MetaTrader 5/);
  assert.match(page.querySelector('.ps-proof-note').textContent,/Other message-source and execution-provider integrations are scoped/);
  assert.doesNotMatch(page.querySelector('main').textContent,/Telegram|TP2|guaranteed profit|100% accurate/i);
  assert.equal(page.querySelectorAll('astro-island, iframe, form').length,0);
  const ids=[...page.querySelectorAll('[id]')].map(n=>n.id);
  assert.equal(new Set(ids).size,ids.length);
  for(const a of page.querySelectorAll('a[href^="#"]')) assert.ok(page.getElementById(a.hash.slice(1)),a.href);
});

test('Paraskeva walkthrough media is local, optional, accessible and built with posters',async()=>{
  const page=await html('/paraskeva/index.html');
  const videos=[...page.querySelectorAll('video')];
  const names=['overview','isolated-instances','custom-rules','recovery','historical-replay'];
  assert.equal(videos.length,names.length);
  for(const [i,video] of videos.entries()){
    const slug=names[i];
    const src=`/assets/video/paraskeva/${slug}.mp4`,poster=`/assets/img/paraskeva/${slug}.webp`;
    assert.equal(video.querySelector('source[type="video/mp4"]').getAttribute('src'),src);
    assert.equal(video.getAttribute('poster'),poster);
    assert.equal(video.getAttribute('preload'),'none');
    assert.ok(video.hasAttribute('controls')&&video.hasAttribute('playsinline'));
    assert.ok(!video.hasAttribute('autoplay')&&!video.hasAttribute('loop'));
    assert.equal(video.getAttribute('width'),'1280');
    assert.equal(video.getAttribute('height'),'720');
    assert.ok(video.getAttribute('aria-label'));
    const caption=page.getElementById(video.getAttribute('aria-describedby'));
    assert.ok(caption?.textContent.includes('CONCEPTUAL ANIMATION'));
    assert.ok(caption?.textContent.includes('Silent'));
    const mp4=await readFile('dist'+src),image=await readFile('dist'+poster);
    assert.equal(mp4.toString('ascii',4,8),'ftyp');
    assert.ok(mp4.length<3_000_000,'Keep each video below 3 MB');
    assert.equal(image.toString('ascii',8,12),'WEBP');
  }
  assert.ok(page.querySelector('#walkthrough video'));
  assert.equal(page.querySelectorAll('#architecture video').length,1);
  assert.equal(page.querySelectorAll('#scenarios video').length,3);
});

test('Paraskeva classification is explicit and keeps a single canonical article URL',()=>{
  const base={articleId:'example',slug:'example',title:'Example article',summary:'Example summary with enough characters',topic:'Architecture',tags:['Paraskeva'],author:'Mitko Mitrov',published:'2026-01-01',status:'published'};
  const entry=(id,project,status='published')=>({data:{...base,articleId:id,slug:id,status,...(project?{project}:{})},body:'Synthetic body'});
  const all=mergeCatalogue([entry('related','paraskeva'),entry('general'),entry('draft-related','paraskeva','draft')],[
    {id:'linked',project:'paraskeva',href:'https://example.com/linked',date:'2026-01-01'},
    {id:'unrelated',topic:'Paraskeva',href:'https://example.com/unrelated',date:'2026-01-01'},
  ]);
  assert.deepEqual(articlesForProject(all,'paraskeva').map(a=>a.id),['related','linked']);
  assert.equal(all.find(a=>a.id==='related').href,'/articles/related/');
  assert.ok(all.some(a=>a.id==='general'));
  assert.ok(all.some(a=>a.id==='unrelated'));
  assert.ok(!all.some(a=>a.id==='draft-related'));
  assert.equal(articleSchema.safeParse({...base,project:'unknown'}).success,false);
  assert.equal(articleSchema.safeParse(base).success,true);
});

test('CMS compiler transfers project metadata, while older documents remain valid',async()=>{
  const root=await mkdtemp(join(tmpdir(),'paraskeva-cms-'));
  try {
    await mkdir(join(root,'src/content/articles'),{recursive:true});
    const base={_type:'article',_id:'synthetic',_rev:'rev1',articleId:'synthetic',slug:{current:'synthetic'},title:'Synthetic article',summary:'Synthetic article description for verification',topic:'Architecture',tags:['architecture'],published:'2026-01-01',body:[{_type:'block',style:'normal',children:[{_type:'span',text:'Synthetic article body',marks:[]}],markDefs:[]}]};
    const tagged=await prepareCms(root,[{...base,project:'paraskeva'}],{request:null});
    assert.equal(tagged.entries[0].data.project,'paraskeva');
    assert.match(await readFile(join(root,'.generated/cms/synthetic.md'),'utf8'),/"project":"paraskeva"/);
    const legacy=await prepareCms(root,[base],{request:null});
    assert.equal(legacy.entries[0].data.project,undefined);
    await assert.rejects(prepareCms(root,[{...base,project:'invalid'}],{request:null}));
  } finally {await rm(root,{recursive:true,force:true});}
});

test('both catalogues use published entries, with only explicit project matches in Paraskeva',async()=>{
  const all=mergeCatalogue(await readPublishedArticles(),external);
  const relevant=articlesForProject(all,'paraskeva');
  const page=await html('/paraskeva/articles/index.html'),home=await html('/paraskeva/index.html'),general=await html('/articles/index.html');
  const links=d=>[...d.querySelectorAll('.article-card-link')].map(a=>a.getAttribute('href'));
  assert.deepEqual(links(page),relevant.map(a=>a.href));
  assert.deepEqual(links(home),relevant.slice(0,3).map(a=>a.href));
  assert.deepEqual(links(general),all.map(a=>a.href));
  assert.equal(page.querySelector('link[rel="canonical"]').href,'https://mitko.mk/paraskeva/articles/');
  assert.equal(page.querySelector('nav[aria-label="Paraskeva navigation"] a[aria-current="page"]').getAttribute('href'),'/paraskeva/articles/');
  for(const article of relevant.filter(a=>a.source==='website')){
    const articlePage=await html(article.href+'index.html');
    assert.equal(articlePage.querySelector('link[rel="canonical"]').href,'https://mitko.mk'+article.href);
    assert.ok(articlePage.querySelector('a[href="/paraskeva/"]'));
  }
});
