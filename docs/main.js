import { profile, socials, devices, experience, skills, education } from './data.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- icons (Lucide, ISC license) ----------
const icon = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICONS = {
  email: icon('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'),
  phone: icon('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>'),
  github: icon('<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>'),
  linkedin: icon('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>'),
};
const SOCIAL_LABEL = { email: 'Email', phone: 'Phone', github: 'GitHub', linkedin: 'LinkedIn' };

// ---------- static content ----------
$('#hero-title').textContent = profile.title;
$('#hero-tagline').textContent = profile.tagline;
$('#year').textContent = new Date().getFullYear();
$('#socials').innerHTML = Object.entries(socials)
  .filter(([, url]) => url)
  .map(([k, url]) => `<li><a href="${esc(url)}" aria-label="${SOCIAL_LABEL[k]}" title="${SOCIAL_LABEL[k]}"${url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${ICONS[k]}</a></li>`)
  .join('');

// ---------- dates ----------
const fmt = (ym) => (ym ? new Date(ym + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Present');
function duration(start, end) {
  const [y1, m1] = start.split('-').map(Number);
  const now = new Date();
  const [y2, m2] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const months = (y2 - y1) * 12 + (m2 - m1);
  const y = Math.floor(months / 12), m = months % 12;
  return [y && `${y} yr${y > 1 ? 's' : ''}`, m && `${m} mo`].filter(Boolean).join(' ') || '1 mo';
}
const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('');

// ---------- work experience ----------
function renderWork(filter) {
  $('#work-filter').hidden = !filter;
  if (filter) $('#filter-name').textContent = devices[filter].name;
  $('#work-list').innerHTML = experience
    .map((job) => {
      const hits = job.bullets.filter(([, tags]) => tags.includes(filter)).length;
      const logo = job.logo
        ? `<div class="logo"><img src="${esc(job.logo)}" alt="${esc(job.company)} logo" loading="lazy"></div>`
        : `<div class="logo initials" aria-hidden="true">${esc(initials(job.company))}</div>`;
      const company = job.url ? `<a href="${esc(job.url)}" target="_blank" rel="noopener">${esc(job.company)}</a>` : esc(job.company);
      return `<article class="job${filter ? (hits ? ' match' : ' dim') : ''}">
        <div class="job-top">${logo}<div><h3>${esc(job.role)}</h3><p class="company">${company}</p></div></div>
        <div class="dates">${fmt(job.start)} – ${fmt(job.end)}
          <span class="badge${job.end ? '' : ' now'}">${job.end ? duration(job.start, job.end) : 'Current · ' + duration(job.start, null)}</span></div>
        <ul>${job.bullets.map(([text, tags]) => `<li class="${filter && tags.includes(filter) ? 'hit' : ''}">${esc(text)}</li>`).join('')}</ul>
      </article>`;
    })
    .join('');
}

// ---------- resume ----------
$('#resume').innerHTML = `
  <header>
    <div>
      <h1>${esc(profile.name)}</h1>
      <p class="role">${esc(profile.title)}</p>
      <p class="contact">
        <a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
        <a href="${esc(socials.phone)}">${esc(profile.phone)}</a>
        <span>${esc(profile.location)}</span>
      </p>
    </div>
    <button class="btn ghost no-print" type="button" onclick="print()">Download PDF</button>
  </header>
  <h2>Summary</h2>
  <p>${esc(profile.summary)}</p>
  <h2>Skills</h2>
  <div class="skills-grid">${skills.map(([k, v]) => `<div><strong>${esc(k)}</strong>${esc(v)}</div>`).join('')}</div>
  <h2>Work Experience</h2>
  ${experience
    .map((j) => `<div class="r-job"><div class="head"><strong>${esc(j.role)} · ${esc(j.company)}</strong><span>${fmt(j.start)} – ${fmt(j.end)}</span></div>
      <ul>${j.bullets.map(([t]) => `<li>${esc(t)}</li>`).join('')}</ul></div>`)
    .join('')}
  <h2>Education</h2>
  <table class="edu">${education.map(([q, s, y]) => `<tr><td><strong>${esc(q)}</strong><br>${esc(s)}</td><td>${esc(y)}</td></tr>`).join('')}</table>`;

// ---------- device card ----------
const card = $('#device-card');
let scene = null;

function showDevice(id) {
  document.querySelectorAll('#device-bar button').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
  if (!id) { card.hidden = true; return; }
  const d = devices[id];
  $('#card-title').textContent = d.name;
  $('#card-text').textContent = d.about;
  $('#card-skills').innerHTML = d.points.map((s) => `<li>${esc(s)}</li>`).join('');
  // filter work experience by this device only when some duties are tagged with it
  const tagged = experience.some((j) => j.bullets.some(([, tags]) => tags.includes(id)));
  $('#card-work').href = tagged ? `#work/${id}` : '#work';
  card.hidden = false;
}
function selectDevice(id) {
  showDevice(id);
  scene?.select(id);
}
card.querySelector('.close').addEventListener('click', () => selectDevice(null));
addEventListener('keydown', (e) => e.key === 'Escape' && selectDevice(null));

$('#device-bar').innerHTML = Object.entries(devices)
  .map(([id, d]) => `<button type="button" data-id="${id}">${esc(d.name)}</button>`)
  .join('');
$('#device-bar').addEventListener('click', (e) => {
  const id = e.target.closest('button')?.dataset.id;
  if (id) selectDevice(id);
});

// 3D scene (falls back to the device buttons if WebGL is unavailable)
import('./scene.js')
  .then(({ createScene }) => {
    scene = createScene($('#scene'), { onSelect: showDevice });
    route();
  })
  .catch((err) => console.warn('3D scene unavailable:', err));

// ---------- routing: #home, #work, #work/<device>, #resume ----------
function route() {
  const [view, arg] = (location.hash.slice(1) || 'home').split('/');
  const name = ['home', 'work', 'resume'].includes(view) ? view : 'home';
  // Work Experience is an overlay, so the 3D home view keeps running behind it.
  $('#view-home').hidden = name === 'resume';
  $('#view-work').hidden = name !== 'work';
  $('#view-resume').hidden = name !== 'resume';
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === name));
  if (name === 'work') {
    renderWork(devices[arg] ? arg : null);
    $('#work-panel').scrollTop = 0;
  }
  scene?.setActive(name !== 'resume');
  if (name === 'resume') scrollTo(0, 0);
}
addEventListener('hashchange', route);
// close the overlay by clicking outside the panel or pressing Escape
$('#view-work').addEventListener('click', (e) => e.target === e.currentTarget && (location.hash = '#home'));
addEventListener('keydown', (e) => e.key === 'Escape' && !$('#view-work').hidden && (location.hash = '#home'));
route();
