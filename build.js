// Gera o site estático em dist/ a partir de content/posts/*.md (sem dependências).
// Uso: node build.js
const fs = require('fs');
const path = require('path');

const SITE = {
  url: (process.env.SITE_URL || process.env.URL || 'https://denisemaia.adv.br').replace(/\/$/, ''),
  nome: 'Denise Maia Advocacia',
  titulo: 'Saúde & Família em Pauta',
  descricao: 'Notícias e decisões sobre planos de saúde, tratamentos, guarda, pensão, divórcio e inventário, explicadas em linguagem simples por Denise Maia, advogada (OAB/CE 39.613).',
  email: 'advocaciadenisemaia@gmail.com',
  oab: 'OAB/CE 39.613',
};
const DIST = path.join(__dirname, 'dist');
const MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const AREAS = { 'Saúde': { nome: 'Direito da Saúde', slug: 'saude' }, 'Família': { nome: 'Direito de Família', slug: 'familia' } };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataBR = iso => { const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number); return a ? `${d} de ${MES[m - 1]} de ${a}` : ''; };
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener">$1</a>');

// Markdown simples: parágrafos, ## títulos, listas com "- ".
function md(text) {
  return text.trim().split(/\n\s*\n/).map(b => {
    b = b.trim();
    if (b.startsWith('## ')) return `<h2>${inline(b.slice(3))}</h2>`;
    if (/^- /m.test(b) && b.split('\n').every(l => l.startsWith('- '))) return '<ul>' + b.split('\n').map(l => `<li>${inline(l.slice(2))}</li>`).join('') + '</ul>';
    return `<p>${inline(b.replace(/\n/g, ' '))}</p>`;
  }).join('\n');
}

function lerPosts() {
  const dir = path.join(__dirname, 'content/posts');
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error('Cabeçalho ausente em ' + f);
    const meta = {};
    for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^"(.*)"$/, '$1'); }
    for (const k of ['titulo', 'area', 'data', 'descricao']) if (!meta[k]) throw new Error(`Campo "${k}" ausente em ${f}`);
    if (!AREAS[meta.area]) throw new Error(`Área inválida em ${f}: use "Saúde" ou "Família"`);
    if (meta.rascunho === 'true') return null;
    const [corpo, pratica] = m[2].split(/^## O que isso significa na prática\s*$/m);
    return { ...meta, slug: f.replace(/\.md$/, ''), corpo: md(corpo), pratica: pratica ? md(pratica) : '' };
  }).filter(Boolean).sort((a, b) => b.data.localeCompare(a.data));
}

const MARCA = fs.readFileSync(path.join(__dirname, 'static/marca-clara.svg'), 'utf8').replace('<svg ', '<svg width="54" height="54" aria-hidden="true" ');
const MARCA_ESCURA = fs.readFileSync(path.join(__dirname, 'static/marca.svg'), 'utf8').replace('<svg ', '<svg aria-hidden="true" ');

function layout({ titulo, descricao, caminho, atual, corpo, jsonld, tipo = 'website' }) {
  const t = titulo ? `${titulo} | ${SITE.nome}` : `${SITE.titulo} | ${SITE.nome}`;
  const url = SITE.url + caminho;
  const nav = [['/', 'Início', 'inicio'], ['/materias/', 'Matérias', 'materias'], ['/sobre/', 'Sobre', 'sobre'], ['/contato/', 'Contato', 'contato']]
    .map(([h, n, k]) => `<a href="${h}"${k === atual ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(descricao || SITE.descricao)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${tipo}">
<meta property="og:title" content="${esc(titulo || SITE.titulo)}">
<meta property="og:description" content="${esc(descricao || SITE.descricao)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:site_name" content="${SITE.nome}">
<meta property="og:locale" content="pt_BR">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="${SITE.titulo}" href="/feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Raleway:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/estilo.css">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="site"><div class="wrap">
<a class="brand" href="/">${MARCA}<div><div class="n">Denise Maia</div><div class="s">ADVOCACIA</div></div></a>
<nav class="menu" aria-label="Menu principal">${nav}</nav>
</div></header>
<main id="conteudo" class="wrap">
${corpo}
</main>
<footer class="site"><div class="wrap">
<p>Conteúdo de caráter exclusivamente informativo. Não substitui a consulta a uma advogada ou advogado sobre o seu caso.</p>
<p>Denise Maia · Advogada · ${SITE.oab} · ${SITE.email}</p>
</div></footer>
</body>
</html>
`;
}

const card = p => `<a class="card" href="/materias/${p.slug}/"><span class="tag">${AREAS[p.area].nome}</span><h3>${esc(p.titulo)}</h3><p>${esc(p.descricao)}</p><span class="date">${dataBR(p.data)}</span></a>`;
const lista = ps => ps.length ? `<div class="grid">${ps.map(card).join('')}</div>` : '<div class="empty">As primeiras matérias estão a caminho. Volte em breve.</div>';

function escrever(rel, html) {
  const f = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  for (const f of fs.readdirSync(path.join(__dirname, 'static'))) fs.copyFileSync(path.join(__dirname, 'static', f), path.join(DIST, f));
  const posts = lerPosts();
  const pessoa = { '@type': 'Attorney', name: 'Denise Maia', url: SITE.url, email: SITE.email, areaServed: 'BR', knowsAbout: ['Direito da Saúde', 'Direito de Família'] };

  escrever('index.html', layout({
    caminho: '/', atual: 'inicio', jsonld: { '@context': 'https://schema.org', ...pessoa },
    corpo: `<section class="hero"><div><span class="tag">Informativo semanal</span><h1>Saúde &amp; Família em Pauta</h1>
<p>Notícias e decisões recentes sobre planos de saúde, tratamentos, guarda, pensão, divórcio e inventário, explicadas em linguagem simples.</p></div>
<div class="art">${MARCA_ESCURA}</div></section>
<div class="sec-title"><h2>Matérias recentes</h2><a href="/materias/">Ver todas</a></div>
${lista(posts.slice(0, 6))}`,
  }));

  const chips = atual => `<nav class="chips" aria-label="Filtrar por área"><a href="/materias/"${!atual ? ' aria-current="page"' : ''}>Todas</a>${Object.values(AREAS).map(a => `<a href="/materias/${a.slug}/"${atual === a.slug ? ' aria-current="page"' : ''}>${a.nome}</a>`).join('')}</nav>`;
  escrever('materias/index.html', layout({ titulo: 'Matérias', caminho: '/materias/', atual: 'materias', corpo: `<div class="page" style="max-width:none"><h1>Matérias</h1>${chips('')}${lista(posts)}</div>` }));
  for (const [k, a] of Object.entries(AREAS)) {
    escrever(`materias/${a.slug}/index.html`, layout({ titulo: a.nome, descricao: `Matérias sobre ${a.nome} explicadas em linguagem simples.`, caminho: `/materias/${a.slug}/`, atual: 'materias', corpo: `<div class="page" style="max-width:none"><h1>${a.nome}</h1>${chips(a.slug)}${lista(posts.filter(p => p.area === k))}</div>` }));
  }

  for (const p of posts) {
    const fonte = p.fonteUrl && /^https:\/\//.test(p.fonteUrl) ? `<a href="${esc(p.fonteUrl)}" rel="noopener">${esc(p.fonteNome || p.fonteUrl)}</a>` : esc(p.fonteNome || '');
    escrever(`materias/${p.slug}/index.html`, layout({
      titulo: p.titulo, descricao: p.descricao, caminho: `/materias/${p.slug}/`, atual: 'materias', tipo: 'article',
      jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: p.titulo, description: p.descricao, datePublished: p.data, inLanguage: 'pt-BR', author: { '@type': 'Person', name: 'Denise Maia' }, mainEntityOfPage: `${SITE.url}/materias/${p.slug}/` },
      corpo: `<article class="post"><a class="back" href="/materias/">← Todas as matérias</a>
<span class="tag" style="display:block">${AREAS[p.area].nome}</span>
<h1>${esc(p.titulo)}</h1><span class="date">${dataBR(p.data)} · por Denise Maia</span>
<div style="margin-top:20px">${p.corpo}</div>
${p.pratica ? `<div class="pratica"><h2>O que isso significa na prática</h2>${p.pratica}</div>` : ''}
${fonte ? `<p class="fonte">Fonte: ${fonte}</p>` : ''}
<p class="aviso">Este texto é informativo e não substitui a análise do seu caso por uma advogada ou advogado.</p></article>`,
    }));
  }

  escrever('sobre/index.html', layout({
    titulo: 'Sobre', descricao: 'Denise Maia, advogada (OAB/CE 39.613), com atuação em Direito da Saúde e Direito de Família.', caminho: '/sobre/', atual: 'sobre', jsonld: { '@context': 'https://schema.org', ...pessoa },
    corpo: `<div class="page"><span class="tag">Sobre</span><h1>Denise Maia</h1>
<p>Advogada inscrita na Ordem dos Advogados do Brasil, Seção do Ceará, sob o nº 39.613, com atuação em <strong>Direito da Saúde</strong> e <strong>Direito de Família</strong>.</p>
<p>No Direito da Saúde, atua em questões envolvendo planos de saúde, cobertura de tratamentos, medicamentos e acesso ao SUS. No Direito de Família, em temas como divórcio, guarda, pensão alimentícia, união estável e inventário.</p>
<p>Este espaço reúne matérias semanais sobre notícias e decisões dessas duas áreas, escritas em linguagem simples, para que pacientes e famílias entendam seus direitos.</p></div>`,
  }));

  escrever('contato/index.html', layout({
    titulo: 'Contato', descricao: 'Contato de Denise Maia, advogada (OAB/CE 39.613).', caminho: '/contato/', atual: 'contato',
    corpo: `<div class="page"><span class="tag">Contato</span><h1>Contato</h1>
<p>Atendimento online.</p>
<p>E-mail: <a href="mailto:${SITE.email}">${SITE.email}</a></p>
<p class="aviso">Denise Maia · Advogada · ${SITE.oab}</p></div>`,
  }));

  escrever('404.html', layout({ titulo: 'Página não encontrada', caminho: '/404.html', corpo: '<div class="page"><h1>Página não encontrada</h1><p><a href="/">Voltar ao início</a></p></div>' }));

  const urls = ['/', '/materias/', '/materias/saude/', '/materias/familia/', '/sobre/', '/contato/', ...posts.map(p => `/materias/${p.slug}/`)];
  escrever('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  escrever('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
  escrever('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${SITE.titulo}</title><link>${SITE.url}/</link><description>${esc(SITE.descricao)}</description><language>pt-br</language>\n${posts.slice(0, 20).map(p => `<item><title>${esc(p.titulo)}</title><link>${SITE.url}/materias/${p.slug}/</link><guid>${SITE.url}/materias/${p.slug}/</guid><pubDate>${new Date(p.data + 'T12:00:00-03:00').toUTCString()}</pubDate><description>${esc(p.descricao)}</description></item>`).join('\n')}\n</channel></rss>\n`);
  console.log(`Site gerado em dist/ com ${posts.length} matéria(s).`);
}

build();
