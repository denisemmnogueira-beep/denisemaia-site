// Gera o site estático em dist/ a partir de content/posts/*.md (sem dependências).
// Uso: node build.js
const fs = require('fs');
const path = require('path');

const SITE = {
  url: (process.env.SITE_URL || 'https://denisemaia.adv.br').replace(/\/$/, ''),
  nome: 'Denise Maia Advocacia',
  titulo: 'Denise Maia Advocacia',
  descricao: 'Respostas claras sobre planos de saúde, tratamentos, pensão, guarda e divórcio, por Denise Maia, advogada (OAB/CE 39.613). Atendimento online.',
  email: 'advocaciadenisemaia@gmail.com',
  instagram: 'adv.denisemaia',
  oab: 'OAB/CE 39.613',
  ga: 'G-8HGLZEN1PY',
};
const DIST = path.join(__dirname, 'dist');
const MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const AREAS = { 'Saúde': 'Direito da Saúde', 'Família': 'Direito de Família' };
const TEMAS = {
  'planos-de-saude': { nome: 'Planos de saúde', area: 'Saúde', desc: 'Negativas de cobertura, reajustes, cancelamentos e carências.' },
  'medicamentos-e-tratamentos': { nome: 'Medicamentos e tratamentos', area: 'Saúde', desc: 'Remédios de alto custo, terapias, cirurgias e acesso pelo SUS.' },
  'pensao': { nome: 'Pensão alimentícia', area: 'Família', desc: 'Pedido, revisão, cobrança e o que entra no cálculo.' },
  'guarda-e-convivencia': { nome: 'Guarda e convivência', area: 'Família', desc: 'Guarda compartilhada, convivência e decisões sobre os filhos.' },
  'divorcio-e-uniao-estavel': { nome: 'Divórcio e união estável', area: 'Família', desc: 'Divórcio, separação, reconhecimento e dissolução de união estável.' },
};
const FORMATOS = { guia: 'Guia completo', pergunta: 'Pergunta prática', diferenca: 'Entenda a diferença', noticia: 'Notícia comentada' };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataBR = iso => { const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number); return a ? `${d} de ${MES[m - 1]} de ${a}` : ''; };
const slugify = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]+)\)/g, '<a href="$2">$1</a>');

// Markdown simples: ## e ### títulos, parágrafos, listas "- " e "1. ", tabelas "| a | b |".
function md(text, toc) {
  return text.trim().split(/\n\s*\n/).map(b => {
    b = b.trim();
    const linhas = b.split('\n');
    if (b.startsWith('## ')) { const t = b.slice(3).trim(); const id = slugify(t); if (toc) toc.push([id, t]); return `<h2 id="${id}">${inline(t)}</h2>`; }
    if (b.startsWith('### ')) return `<h3>${inline(b.slice(4))}</h3>`;
    if (linhas.every(l => /^- /.test(l))) return '<ul>' + linhas.map(l => `<li>${inline(l.slice(2))}</li>`).join('') + '</ul>';
    if (linhas.every(l => /^\d+\. /.test(l))) return '<ol>' + linhas.map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('') + '</ol>';
    if (linhas.every(l => l.trim().startsWith('|'))) {
      const cels = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const corpo = linhas.filter((l, i) => !(i === 1 && /^[\s|:-]+$/.test(l)));
      const [cab, ...rows] = corpo.map(cels);
      return `<div class="tabela"><table><thead><tr>${cab.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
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
    if (!meta.tema && meta.area) meta.tema = meta.area === 'Saúde' ? 'planos-de-saude' : 'divorcio-e-uniao-estavel'; // compatibilidade com o formato antigo
    for (const k of ['titulo', 'tema', 'data', 'descricao']) if (!meta[k]) throw new Error(`Campo "${k}" ausente em ${f}`);
    if (!TEMAS[meta.tema]) throw new Error(`Tema inválido em ${f}: use ${Object.keys(TEMAS).join(', ')}`);
    meta.formato = meta.formato || 'noticia';
    if (!FORMATOS[meta.formato]) throw new Error(`Formato inválido em ${f}: use ${Object.keys(FORMATOS).join(', ')}`);
    if (meta.rascunho === 'true') return null;
    const toc = [];
    return { ...meta, area: TEMAS[meta.tema].area, slug: f.replace(/\.md$/, ''), html: md(m[2], toc), toc };
  }).filter(Boolean).sort((a, b) => (b.atualizado || b.data).localeCompare(a.atualizado || a.data));
}

const svg = (f, attrs) => fs.readFileSync(path.join(__dirname, 'static', f), 'utf8').replace('<svg ', `<svg ${attrs} `);
const MARCA = svg('marca-clara.svg', 'width="54" height="54" aria-hidden="true"');
const MARCA_ESCURA = svg('marca.svg', 'aria-hidden="true"');
const IG = `https://www.instagram.com/${SITE.instagram}/`;
const FOTO = fs.existsSync(path.join(__dirname, 'static/denise.jpg')) ? '/denise.jpg' : '';

function layout({ titulo, descricao, caminho, atual, corpo, jsonld, tipo = 'website' }) {
  const t = titulo ? `${titulo} | ${SITE.nome}` : `${SITE.nome} | Direito da Saúde e de Família`;
  const url = SITE.url + caminho;
  const nav = [['/', 'Início', 'inicio'], ['/sobre/', 'Sobre', 'sobre'], ['/materias/', 'Conteúdos', 'materias'], ['/como-funciona/', 'Atendimento', 'como'], ['/contato/', 'Contato', 'contato']]
    .map(([h, n, k]) => `<a href="${h}"${k === atual ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="msvalidate.01" content="902FAFD8AD9370F73B0743029E456F23">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(descricao || SITE.descricao)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${tipo}">
<meta property="og:title" content="${esc(titulo || SITE.nome + ' | Direito da Saúde e de Família')}">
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
<nav class="temas-rodape" aria-label="Temas">${Object.entries(TEMAS).map(([k, v]) => `<a href="/temas/${k}/">${v.nome}</a>`).join('')}</nav>
<p>Conteúdo de caráter exclusivamente informativo. Não substitui a consulta a uma advogada ou advogado sobre o seu caso.</p>
<p>Denise Maia · Advogada · ${SITE.oab} · <a href="mailto:${SITE.email}">${SITE.email}</a> · <a href="${IG}">@${SITE.instagram}</a></p>
<p><a href="/privacidade/">Privacidade e cookies</a> · <a href="#" id="rever-cookies">Preferências de cookies</a></p>
</div></footer>
<a class="flutuante" href="/contato/">Contato</a>
<div class="cookies" id="cookies" hidden role="dialog" aria-live="polite" aria-label="Aviso de cookies">
<p>Usamos cookies de estatística (Google Analytics) para entender como o site é usado. Você escolhe se aceita. <a href="/privacidade/">Saiba mais</a></p>
<div class="cookies-botoes"><button type="button" class="botao" id="cookies-aceitar">Aceitar</button><button type="button" class="botao-sec" id="cookies-recusar">Recusar</button></div>
</div>
<script>
(function(){
  var ID='${SITE.ga}', KEY='dm-cookies';
  function get(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function set(v){try{localStorage.setItem(KEY,v)}catch(e){}}
  function carregar(){
    if(window.__ga)return; window.__ga=1;
    var s=document.createElement('script'); s.async=1; s.src='https://www.googletagmanager.com/gtag/js?id='+ID; document.head.appendChild(s);
    window.dataLayer=window.dataLayer||[]; window.gtag=function(){dataLayer.push(arguments)};
    gtag('js',new Date()); gtag('config',ID,{anonymize_ip:true});
  }
  var b=document.getElementById('cookies'), v=get();
  if(v==='sim')carregar(); else if(!v)b.hidden=false;
  document.getElementById('cookies-aceitar').onclick=function(){set('sim');b.hidden=true;carregar()};
  document.getElementById('cookies-recusar').onclick=function(){set('nao');b.hidden=true};
  var r=document.getElementById('rever-cookies'); if(r)r.onclick=function(e){e.preventDefault();b.hidden=false};
})();
</script>
</body>
</html>
`;
}

const card = p => `<a class="card" href="/materias/${p.slug}/"><span class="selo selo-${p.formato}">${FORMATOS[p.formato]}</span><h3>${esc(p.titulo)}</h3><p>${esc(p.descricao)}</p><span class="date"><span>${TEMAS[p.tema].nome}</span> · <span>${dataBR(p.atualizado || p.data)}</span></span></a>`;
const lista = ps => ps.length ? `<div class="grid">${ps.map(card).join('')}</div>` : '<div class="empty">Os primeiros conteúdos estão a caminho. Volte em breve.</div>';
const temaCards = () => `<div class="temas">${Object.entries(TEMAS).map(([k, v]) => `<a class="tema" href="/temas/${k}/"><span class="tag">${AREAS[v.area]}</span><strong>${v.nome}</strong><span>${v.desc}</span></a>`).join('')}</div>`;
const chips = atual => `<nav class="chips" aria-label="Filtrar por tema"><a href="/materias/"${!atual ? ' aria-current="page"' : ''}>Todos</a>${Object.entries(TEMAS).map(([k, v]) => `<a href="/temas/${k}/"${atual === k ? ' aria-current="page"' : ''}>${v.nome}</a>`).join('')}</nav>`;

const autora = () => `<aside class="autora" aria-label="Sobre a autora">
<div class="foto">${FOTO ? `<img src="${FOTO}" alt="Denise Maia" width="96" height="96">` : MARCA_ESCURA}</div>
<div><strong>Denise Maia</strong><span class="date">Advogada · ${SITE.oab}</span>
<p>Atua em Direito da Saúde e Direito de Família, com atendimento online.</p>
<p class="links"><a href="/como-funciona/">Como funciona o atendimento</a> · <a href="mailto:${SITE.email}">E-mail</a> · <a href="${IG}">Instagram</a></p></div>
</aside>`;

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
  const pessoa = { '@type': 'Attorney', name: 'Denise Maia', url: SITE.url, email: SITE.email, sameAs: [IG], areaServed: 'BR', knowsAbout: ['Direito da Saúde', 'Direito de Família'] };
  const guias = posts.filter(p => p.formato === 'guia');

  const recentes = posts.slice(0, 5);
  const destaque = recentes[0];
  const areasBloco = Object.entries(AREAS).map(([k, nome]) => `<div class="area"><h3>${nome}</h3><ul>${Object.entries(TEMAS).filter(([, v]) => v.area === k).map(([s, v]) => `<li><a href="/temas/${s}/">${v.nome}</a><span>${v.desc}</span></li>`).join('')}</ul></div>`).join('');
  escrever('index.html', layout({
    caminho: '/', atual: 'inicio', jsonld: { '@context': 'https://schema.org', ...pessoa },
    corpo: `<section class="hero compacto"><div><span class="tag">Direito da Saúde · Direito de Família · Atendimento online</span><h1>Saúde e família, com informação e cuidado.</h1>
<p>Advocacia e conteúdo jurídico por Denise Maia, ${SITE.oab}.</p>
<p><a class="botao" href="/como-funciona/">Como funciona o atendimento</a></p></div>
<div class="art">${FOTO ? `<img src="${FOTO}" alt="Denise Maia">` : MARCA_ESCURA}</div></section>
<div class="sec-title"><h2>Conteúdos recentes</h2>${posts.length ? '<a href="/materias/">Ver todos</a>' : ''}</div>
${destaque ? `<div class="recentes"><a class="card destaque" href="/materias/${destaque.slug}/"><span class="selo selo-${destaque.formato}">${FORMATOS[destaque.formato]}</span><h3>${esc(destaque.titulo)}</h3><p>${esc(destaque.descricao)}</p><span class="date"><span>${TEMAS[destaque.tema].nome}</span> · <span>${dataBR(destaque.atualizado || destaque.data)}</span></span></a>${recentes.length > 1 ? `<div class="lado">${recentes.slice(1).map(card).join('')}</div>` : ''}</div>` : lista([])}
<div class="sec-title"><h2>Áreas de atuação</h2></div>
<div class="areas">${areasBloco}</div>
<section class="faixa"><div class="sec-title"><h2>Como funciona o atendimento</h2><a href="/como-funciona/">Saiba mais</a></div>
<ol class="passos-h"><li><strong>Primeiro contato</strong><span>Por e-mail ou Instagram, contando o que aconteceu.</span></li><li><strong>Documentos</strong><span>Você recebe a orientação sobre o que separar.</span></li><li><strong>Videochamada</strong><span>Conversa sobre a situação e os caminhos possíveis.</span></li><li><strong>Acompanhamento</strong><span>Tudo a distância, com contrato eletrônico.</span></li></ol></section>`,
  }));

  escrever('materias/index.html', layout({ titulo: 'Conteúdos', caminho: '/materias/', atual: 'materias', corpo: `<div class="page larga"><h1>Conteúdos</h1>${chips('')}${lista(posts)}</div>` }));
  for (const [k, v] of Object.entries(TEMAS)) {
    const ps = posts.filter(p => p.tema === k);
    const g = ps.filter(p => p.formato === 'guia');
    escrever(`temas/${k}/index.html`, layout({ titulo: v.nome, descricao: `${v.nome}: ${v.desc} Explicado em linguagem simples.`, caminho: `/temas/${k}/`, atual: 'materias',
      corpo: `<div class="page larga"><span class="tag">${AREAS[v.area]}</span><h1>${v.nome}</h1><p class="lead">${v.desc}</p>${chips(k)}${g.length ? `<h2 class="sub">Comece por aqui</h2>${lista(g)}` : ''}${lista(ps.filter(p => p.formato !== 'guia'))}</div>` }));
  }

  for (const p of posts) {
    const fonte = p.fonteUrl && /^https:\/\//.test(p.fonteUrl) ? `<a href="${esc(p.fonteUrl)}" rel="noopener">${esc(p.fonteNome || p.fonteUrl)}</a>` : esc(p.fonteNome || '');
    const relacionados = posts.filter(o => o.tema === p.tema && o.slug !== p.slug).sort((a, b) => (b.formato === 'guia') - (a.formato === 'guia')).slice(0, 3);
    const indice = p.formato === 'guia' && p.toc.length > 2 ? `<nav class="indice" aria-label="Neste guia"><strong>Neste guia</strong><ol>${p.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>` : '';
    escrever(`materias/${p.slug}/index.html`, layout({
      titulo: p.titulo, descricao: p.descricao, caminho: `/materias/${p.slug}/`, atual: 'materias', tipo: 'article',
      jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: p.titulo, description: p.descricao, datePublished: p.data, dateModified: p.atualizado || p.data, inLanguage: 'pt-BR', author: { '@type': 'Person', name: 'Denise Maia', url: `${SITE.url}/sobre/` }, mainEntityOfPage: `${SITE.url}/materias/${p.slug}/` },
      corpo: `<article class="post formato-${p.formato}"><a class="back" href="/temas/${p.tema}/">← ${TEMAS[p.tema].nome}</a>
<span class="selo selo-${p.formato}">${FORMATOS[p.formato]}</span>
<h1>${esc(p.titulo)}</h1><span class="date">Por Denise Maia · ${p.atualizado ? 'atualizado em ' + dataBR(p.atualizado) : dataBR(p.data)}</span>
<p class="lead">${esc(p.descricao)}</p>
${indice}
<div class="corpo">${p.html}</div>
${fonte ? `<p class="fonte">Fonte: ${fonte}</p>` : ''}
<p class="aviso">Este texto é informativo e não substitui a análise do seu caso por uma advogada ou advogado.</p>
${autora()}
${relacionados.length ? `<h2 class="sub">Leia também</h2>${lista(relacionados)}` : ''}</article>`,
    }));
  }

  escrever('como-funciona/index.html', layout({
    titulo: 'Como funciona o atendimento', descricao: 'Como funciona o atendimento online de Denise Maia, advogada em Direito da Saúde e de Família.', caminho: '/como-funciona/', atual: 'como',
    corpo: `<div class="page"><span class="tag">Atendimento online</span><h1>Como funciona o atendimento</h1>
<p class="lead">Todo o atendimento é feito a distância, por mensagem, e-mail e videochamada, para que você não precise se deslocar.</p>
<ol class="passos">
<li><strong>Primeiro contato.</strong> Envie um e-mail para <a href="mailto:${SITE.email}">${SITE.email}</a> ou uma mensagem pelo Instagram <a href="${IG}">@${SITE.instagram}</a>, contando em poucas linhas o que aconteceu.</li>
<li><strong>Documentos.</strong> Você recebe a orientação sobre quais documentos separar para a análise, como contrato, negativa por escrito, relatório médico ou certidões, conforme o caso.</li>
<li><strong>Consulta por videochamada.</strong> Conversamos sobre a sua situação, os caminhos possíveis e os próximos passos, com linguagem clara.</li>
<li><strong>Acompanhamento.</strong> Se você decidir seguir, o contrato é assinado eletronicamente e você acompanha cada etapa a distância.</li>
</ol>
<p class="aviso">As informações que você enviar são tratadas com sigilo profissional e de acordo com a Lei Geral de Proteção de Dados.</p></div>`,
  }));

  escrever('sobre/index.html', layout({
    titulo: 'Sobre', descricao: 'Denise Maia, advogada (OAB/CE 39.613), com atuação em Direito da Saúde e Direito de Família.', caminho: '/sobre/', atual: 'sobre', jsonld: { '@context': 'https://schema.org', ...pessoa },
    corpo: `<div class="page"><span class="tag">Sobre</span><h1>Denise Maia</h1>
${FOTO ? `<img class="retrato" src="${FOTO}" alt="Denise Maia">` : ''}
<p>Advogada inscrita na Ordem dos Advogados do Brasil, Seção do Ceará, sob o nº 39.613, com atuação em <strong>Direito da Saúde</strong> e <strong>Direito de Família</strong>.</p>
<p>No Direito da Saúde, atua em questões envolvendo planos de saúde, cobertura de tratamentos, medicamentos e acesso ao SUS. No Direito de Família, em temas como divórcio, guarda, pensão alimentícia e união estável.</p>
<p>Este espaço reúne guias e respostas sobre essas duas áreas, escritos em linguagem simples, para que pacientes e famílias entendam seus direitos.</p>
<p><a class="botao" href="/como-funciona/">Como funciona o atendimento</a></p></div>`,
  }));

  escrever('contato/index.html', layout({
    titulo: 'Contato', descricao: 'Contato de Denise Maia, advogada (OAB/CE 39.613). Atendimento online.', caminho: '/contato/', atual: 'contato',
    corpo: `<div class="page"><span class="tag">Contato</span><h1>Contato</h1>
<p class="lead">Atendimento online em Direito da Saúde e Direito de Família.</p>
<div class="contatos">
<a class="contato" href="mailto:${SITE.email}"><span class="tag">E-mail</span><strong>${SITE.email}</strong></a>
<a class="contato" href="${IG}"><span class="tag">Instagram</span><strong>@${SITE.instagram}</strong></a>
</div>
<p><a href="/como-funciona/">Veja como funciona o atendimento</a></p>
<p class="aviso">Denise Maia · Advogada · ${SITE.oab}</p></div>`,
  }));

  escrever('privacidade/index.html', layout({
    titulo: 'Privacidade e cookies', descricao: 'Como o site de Denise Maia Advocacia trata dados pessoais e usa cookies, conforme a LGPD.', caminho: '/privacidade/',
    corpo: `<div class="page"><span class="tag">LGPD</span><h1>Privacidade e cookies</h1>
<p>Este site é mantido por Denise Maia, advogada (${SITE.oab}), e tem caráter exclusivamente informativo.</p>
<h2>Estatísticas de acesso</h2>
<p>Com a sua autorização, o site usa o Google Analytics para medir de forma agregada quantas pessoas visitam as páginas, de onde vêm e quais conteúdos são mais lidos. Essas informações servem apenas para melhorar o site. O Google Analytics só é ativado se você clicar em "Aceitar" no aviso de cookies.</p>
<p>Você pode mudar sua escolha a qualquer momento em "Preferências de cookies", no rodapé de qualquer página, ou apagando os dados do site no seu navegador.</p>
<h2>Contato</h2>
<p>O site não tem formulários e não coleta dados pessoais diretamente. Se você escrever por e-mail ou pelo Instagram, as informações enviadas são tratadas com sigilo profissional e de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018), apenas para responder ao seu contato.</p>
<h2>Seus direitos</h2>
<p>Você pode pedir informações, correção ou exclusão dos seus dados pelo e-mail <a href="mailto:${SITE.email}">${SITE.email}</a>.</p></div>`,
  }));

  escrever('404.html', layout({ titulo: 'Página não encontrada', caminho: '/404.html', corpo: '<div class="page"><h1>Página não encontrada</h1><p><a href="/">Voltar ao início</a></p></div>' }));

  const urls = ['/', '/materias/', '/como-funciona/', '/sobre/', '/contato/', '/privacidade/', ...Object.keys(TEMAS).map(k => `/temas/${k}/`), ...posts.map(p => `/materias/${p.slug}/`)];
  escrever('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE.url}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  escrever('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
  escrever('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${SITE.titulo}</title><link>${SITE.url}/</link><description>${esc(SITE.descricao)}</description><language>pt-br</language>\n${posts.slice(0, 20).map(p => `<item><title>${esc(p.titulo)}</title><link>${SITE.url}/materias/${p.slug}/</link><guid>${SITE.url}/materias/${p.slug}/</guid><pubDate>${new Date(p.data + 'T12:00:00-03:00').toUTCString()}</pubDate><description>${esc(p.descricao)}</description></item>`).join('\n')}\n</channel></rss>\n`);
  console.log(`Site gerado em dist/ com ${posts.length} conteúdo(s).`);
}

build();
