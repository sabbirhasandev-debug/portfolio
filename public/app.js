const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const url = u => /^(https?:\/\/|mailto:|tel:)/i.test(u || '') ? esc(u) : '';
const link = (u, t, c = '') => url(u) ? `<a class="${c}" href="${url(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : '';
// Blank line = new paragraph; single line breaks and non-breaking spaces become normal spaces
const paras = t => String(t || '').replace(/\u00a0/g, ' ').split(/\n\s*\n/).filter(x => x.trim()).map(x => `<p>${esc(x.trim())}</p>`).join('');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

(async () => {
  const main = document.querySelector('main');
  let d;
  try {
    const r = await fetch('/api/content');
    if (!r.ok) throw 0;
    d = await r.json();
  } catch { main.innerHTML = '<p class="hero">Could not load the portfolio. Please refresh.</p>'; return; }
  const p = d.profile || {};
  document.title = p.name ? `${p.name} | ${p.title || 'Portfolio'}` : 'Portfolio';
  const nav = [];
  const ic = n => `<i data-lucide="${n}"></i>`;
  const icons = ['github','linkedin','facebook','instagram','twitter','youtube','dribbble','twitch','slack','figma','codepen','gitlab'];
  const social = s => {
    const k = `${s.label} ${s.url}`.toLowerCase();
    const n = icons.find(i => k.includes(i)) || (k.includes('x.com/') ? 'twitter' : k.includes('whatsapp') || k.includes('telegram') ? 'message-circle' : 'link');
    return url(s.url) ? `<a class="icon" href="${url(s.url)}" target="_blank" rel="noopener" title="${esc(s.label)}" aria-label="${esc(s.label)}">${ic(n)}</a>` : '';
  };
  const btn = (u, t, i, c = '') => url(u) ? `<a class="btn ${c}" href="${url(u)}" target="_blank" rel="noopener">${ic(i)}${t}</a>` : '';
  const section = (id, title, icon, items, cls, fn) => {
    if (!items?.length) return '';
    nav.push(`<a href="#${id}" aria-label="${title}">${ic(icon)}<span>${title}</span></a>`);
    return `<section id="${id}"><h2>${ic(icon)}${title}</h2><div class="${cls}">${items.map(fn).join('')}</div></section>`;
  };
  const timeline = i => x => `<article>${ic(i)}<div><h3>${esc(x.title)}</h3><small>${esc([x.place, x.period].filter(Boolean).join(', '))}</small>${paras(x.text)}</div></article>`;
  const card = x => `<article class="card">${url(x.image) ? `<img src="${url(x.image)}" alt="${esc(x.title)}" loading="lazy">` : ''}
    <div><h3>${esc(x.title)}</h3>${paras(x.text)}${btn(x.link, 'View', 'external-link')}</div></article>`;

  main.innerHTML = `<header class="hero"><div>
    <h1>${esc(p.name || 'Your name')}</h1><h3>${esc(p.title || 'Add your details at /admin')}</h3><p>${esc(p.tagline)}</p>
    <div class="row">${btn(p.email && 'mailto:' + p.email, 'Email me', 'mail', 'main')}${btn(p.website, 'Website', 'globe')}${btn(p.resume, 'Résumé', 'file-text')}</div>
    <div class="row">${(d.socials || []).map(social).join('')}</div></div>
    <div class="photo">${url(p.photo) ? `<img src="${url(p.photo)}" alt="${esc(p.name)}">` : `<span>${esc((p.name || 'P')[0])}</span>`}</div></header>`
    + section('about', 'About', 'user', p.about ? [p.about] : [], '', t => `<div class="about">${paras(t)}</div>`)
    + section('skills', 'Skills', 'zap', d.skills, 'chips', x => `<span>${ic('sparkles')}${esc(x.name)}</span>`)
    + section('projects', 'Projects', 'layout-grid', d.projects, 'grid', card)
    + section('services', 'Services', 'wrench', d.services, 'grid', card)
    + section('experience', 'Experience', 'briefcase', d.experience, 'time', timeline('briefcase'))
    + section('education', 'Education', 'graduation-cap', d.education, 'time', timeline('graduation-cap'));
  document.querySelector('nav').innerHTML = nav.join('');
  document.querySelector('footer').innerHTML = [['user', p.name], ['map-pin', p.location], ['phone', p.phone], ['mail', p.email]]
    .filter(x => x[1]).map(x => `<span>${ic(x[0])}${esc(x[1])}</span>`).join('');
  window.lucide?.createIcons();

  if (!still) document.querySelectorAll('.card, .photo').forEach(c => {
    c.onpointermove = e => {
      if (e.pointerType !== 'mouse') return;
      const r = c.getBoundingClientRect();
      c.style.transform = `rotateY(${((e.clientX - r.left) / r.width - .5) * 12}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 12}deg)`;
    };
    c.onpointerleave = () => c.style.transform = '';
  });
})();

// 3D background: a rippling wireframe sphere inside a star field
if (window.THREE) try {
  const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('bg'), alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 100);
  cam.position.z = 9;
  const knot = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 5),
    new THREE.MeshBasicMaterial({ color: 0x9d8cff, wireframe: true, transparent: true, opacity: .22 }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: 2400 }, () => (Math.random() - .5) * 30), 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xff7a59, size: .045 }));
  scene.add(knot, stars);
  let mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  const pos = knot.geometry.attributes.position, base = pos.array.slice();
  const draw = (t = 0) => {
    for (let i = 0; i < base.length; i += 3) {
      const k = 1 + .12 * Math.sin(base[i] * 1.6 + t * .0012) * Math.cos(base[i + 1] * 1.6 + t * .0009);
      pos.array[i] = base[i] * k; pos.array[i + 1] = base[i + 1] * k; pos.array[i + 2] = base[i + 2] * k;
    }
    pos.needsUpdate = true;
    knot.rotation.set(t * .00012 + my, t * .00018 + mx, 0);
    stars.rotation.y = t * .00002 + scrollY * .0002;
    renderer.render(scene, cam);
    if (!still) requestAnimationFrame(draw);
  };
  const size = () => {
    renderer.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    knot.position.x = innerWidth > 800 ? 3.5 : 0;
    if (still) renderer.render(scene, cam);
  };
  addEventListener('resize', size); size(); draw();
} catch (e) { console.warn('3D background unavailable', e); }
