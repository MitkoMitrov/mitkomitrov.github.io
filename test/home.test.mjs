import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {resolve, sep} from 'node:path';
import {JSDOM} from 'jsdom';
import {articles as external} from '../src/data/portfolio.mjs';
import {readPublishedArticles} from '../scripts/article-metadata.mjs';
import {mergeCatalogue} from '../src/lib/article-model.mjs';
const articles = mergeCatalogue(await readPublishedArticles(), external).slice(0, 3);

const html = await readFile('dist/index.html', 'utf8');
const document = new JSDOM(html, {url: 'https://mitko.mk/'}).window.document;

test('homepage renders the agreed hierarchy and shared navigation without JavaScript', () => {
  assert.deepEqual([...document.querySelectorAll('main > section')].map(section => section.id), ['home', 'paraskeva', 'experience', 'work', 'articles', 'contact']);
  assert.deepEqual([...document.querySelectorAll('nav[aria-label="Primary navigation"] a')].map(link => link.textContent), ['Paraskeva', 'Articles', 'Experience', 'Projects']);
  assert.deepEqual([...document.querySelectorAll('nav[aria-label="Primary navigation"] a')].map(link => link.getAttribute('href')), ['/paraskeva/', '/articles/', '/#experience', '/work/']);
  assert.match(document.querySelector('h1').textContent, /Software Engineer\s*& Product Builder\./);
  assert.match(document.querySelector('.mm-author').textContent, /Mitko Mitrov/);
  assert.equal(document.querySelector('.brand img').getAttribute('src'), '/assets/brand/mm-header.svg');
  assert.equal(document.querySelector('link[rel="icon"]').getAttribute('href'), '/assets/brand/mm-icon.svg');
  const summary = document.querySelector('#skills').textContent.trim();
  assert.match(summary, /\.NET and React/);
  assert.ok(summary.split(/\s+/).length <= 40);
  assert.equal(document.querySelector('#experience a').href, 'mailto:mitkomitrov09@gmail.com?subject=CV%20request');
  assert.equal(document.querySelectorAll('a[href="/CV/CV.html"]').length, 0, 'No CV action in the minimal homepage');
  assert.equal(document.querySelectorAll('.timeline > li').length, 3);
  assert.deepEqual([...document.querySelectorAll('.timeline h3')].map(item => item.textContent), ['Meta5Team', 'Freelance', 'SPD Computing']);
  assert.deepEqual([...document.querySelectorAll('.timeline-period time')].map(time => time.dateTime), ['2022-03', '2021-10', '2026-03', '2019-10', '2021-05']);
  assert.match(document.querySelectorAll('.timeline-period')[1].textContent, /4 yrs 6 mos/);
  const highlights = document.querySelector('.timeline').textContent;
  for (const topic of ['ASP.NET Core', 'React', 'bank branches', 'sports booking', 'Vue.js', '.NET MAUI']) assert.ok(highlights.includes(topic), `Missing portfolio highlight: ${topic}`);
  for (const entry of document.querySelectorAll('.timeline-highlights')) assert.ok(entry.children.length === 1, 'Keep each role focused on selected highlights');
  for (const entry of document.querySelectorAll('.timeline-content')) assert.ok(entry.querySelector('ul > li'), 'Use scannable experience bullets');
  assert.doesNotMatch([...document.querySelectorAll('.timeline-highlights, .project-summary')].map(node => node.textContent).join(' '), /\d|\b(?:daily active users|bookings per month)\b/i, 'Omit operational counts and percentages');
  assert.equal(document.querySelector('meta[name="color-scheme"]').content, 'light dark');
  assert.equal(document.querySelectorAll('main').length, 1);
  assert.equal(document.querySelectorAll('h1').length, 1);
  assert.ok(document.title.includes('Mitko Mitrov'));
  assert.equal(document.querySelector('link[rel="canonical"]').href, 'https://mitko.mk/');
  assert.equal(document.querySelectorAll('script:not([type="application/ld+json"]):not([data-analytics-bootstrap])').length, 0);
  assert.equal(document.querySelectorAll('astro-island').length, 0);
  const person = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
  assert.equal(person.name, 'Mitko Mitrov');
  assert.equal(document.querySelectorAll('form, iframe, canvas').length, 0);
});

test('selected work highlights a live product alongside past and development projects', () => {
  const work = [...document.querySelectorAll('.project-list > li')];
  assert.equal(work.length, 3);
  assert.match(work[0].textContent, /MarketAgent.*Finnhub.*OpenAI/s);
  const liveProject = work[0].querySelector('a[data-project-site]');
  assert.equal(liveProject.href, 'https://mitko.mk/MarketAgent/');
  assert.equal(liveProject.textContent.trim(), 'Explore MarketAgent');
  assert.equal(liveProject.closest('[data-project-id]').dataset.projectId, 'marketagent');
  assert.match(work[1].textContent, /Imenologija.*In development/s);
  assert.match(work[2].textContent, /Past project.*article categorization.*Nginx caching/s);
  for (const item of work) {
    assert.ok(item.querySelector('h3'));
    assert.ok(item.querySelector('.project-summary').textContent.length > 50);
  }
  assert.equal(document.querySelectorAll('a[href*="whowinselections.com"], a[href*="imenologija.mk"]').length, 0, 'Do not advertise unverified products as live');
  assert.doesNotMatch(document.querySelector('main').textContent, /coming soon|lorem ipsum|guarantee zero|15% returning/i);
});

test('homepage links the latest three published articles in descending publication order', () => {
  const links = [...document.querySelectorAll('#articles .article-link')];
  assert.equal(links.length, 3);
  assert.deepEqual(links.map(link => link.getAttribute('href')), articles.map(article => article.href));
  assert.ok(links.some(link => new URL(link.href).hostname === 'mitko.mk'));
  const dates = [...document.querySelectorAll('#articles time')].map(time => time.dateTime);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.match(document.querySelector('#articles').textContent, /Practical engineering/i);
  assert.equal(document.querySelector('.all-articles-link').getAttribute('href'), '/articles/');
  assert.equal(document.querySelector('.all-articles-link').textContent.trim(), 'See all articles');
});

test('every first-party URL, stylesheet and preserved bookmark resolves in the static artifact', async () => {
  const ids = [...document.querySelectorAll('[id]')].map(element => element.id);
  assert.equal(new Set(ids).size, ids.length, 'Duplicate IDs break navigation');
  for (const id of ['about', 'experience', 'skills', 'work', 'contact']) assert.ok(document.getElementById(id));
  for (const element of document.querySelectorAll('a[href], img[src], link[href]')) {
    const attribute = element.hasAttribute('src') ? 'src' : 'href';
    const raw = element.getAttribute(attribute);
    assert.ok(raw && raw !== '#', `Empty link on ${element.outerHTML}`);
    const url = new URL(raw, 'https://mitko.mk/');
    if (url.origin !== 'https://mitko.mk') continue;
    // This project is deployed by its own repository, outside the portfolio artifact.
    if (element.matches('a[data-project-site]') && url.href === 'https://mitko.mk/MarketAgent/') continue;
    if (url.hash) assert.ok(document.getElementById(decodeURIComponent(url.hash.slice(1))), `Missing target ${url.hash}`);
    const file = resolve('dist', '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    assert.ok(file.startsWith(resolve('dist') + sep));
    await access(file);
  }
});

test('keyboard and semantic access have a skip target, section labels and working contact links', async () => {
  assert.equal(document.querySelector('body > a.skip-link').getAttribute('href'), '#main');
  assert.equal(document.querySelector('main').getAttribute('tabindex'), '-1');
  for (const section of document.querySelectorAll('main > section')) {
    assert.ok(document.getElementById(section.getAttribute('aria-labelledby')));
  }
  for (const image of document.querySelectorAll('img')) assert.ok(image.hasAttribute('alt'));
  assert.equal(document.querySelector('.header-contact').href, 'mailto:mitkomitrov09@gmail.com');
  assert.equal(document.querySelector('.contact-email').href, 'mailto:mitkomitrov09@gmail.com');
  assert.deepEqual([...document.querySelectorAll('#home a')].map(a => a.getAttribute('href')), ['/about/', '/work/', '#experience']);
  {
    const scope = document.querySelector('footer');
    const icons = [...scope.querySelectorAll('.contact-links a')];
    assert.equal(icons.length, 2);
    assert.equal(icons[0].href, 'https://www.linkedin.com/in/mitko-mitrov-14aa3b191/');
    assert.equal(icons[1].href, 'mailto:mitkomitrov09@gmail.com');
    for (const link of icons) {
      assert.ok(link.getAttribute('aria-label'));
      assert.equal(link.querySelector('svg').getAttribute('aria-hidden'), 'true');
    }
  }
  assert.equal(document.querySelectorAll('a[target="_blank"]').length, 0);
  const css = await readFile('src/styles/global.css', 'utf8');
  assert.match(css, /a:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--accent\)/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  // Check actual foreground/background contrast for either light or dark palettes.
  const luminance = hex => {
    const rgb = hex.match(/[\da-f]{2}/gi).map(value => parseInt(value, 16) / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const color = name => css.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))[1];
  const background = luminance(color('background'));
  for (const name of ['text', 'muted', 'accent']) {
    const foreground = luminance(color(name));
    assert.ok((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05) >= 4.5, `${name} text fails AA contrast`);
  }
});
