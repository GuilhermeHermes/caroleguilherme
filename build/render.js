/**
 * Monta o HTML de todas as seções a partir do site.config.js.
 * Roda no build (Node), então o HTML final já chega pronto ao navegador:
 * rápido no celular e com bom preview no WhatsApp.
 */
import { renderSVG } from 'uqr';
import { gerarPayloadPix, normalizarChave } from './pix.js';

// ---------- utilidades ----------
export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Data/hora do evento como objeto Date (instante absoluto). */
export function dataEvento(c) {
  return new Date(`${c.data}T${c.horario}:00${c.fuso}`);
}

/** "6 de setembro de 2027", "segunda-feira", "15h30" — sem depender do fuso do servidor. */
export function datasFormatadas(c) {
  const [a, m, d] = c.data.split('-').map(Number);
  const meioDia = new Date(Date.UTC(a, m - 1, d, 12));
  const fmt = (o) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...o }).format(meioDia);
  const [h, min] = c.horario.split(':');
  return {
    extenso: fmt({ day: 'numeric', month: 'long', year: 'numeric' }),
    curta: `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${a}`,
    semana: fmt({ weekday: 'long' }),
    dia: d,
    mes: fmt({ month: 'long' }),
    ano: a,
    hora: min === '00' ? `${Number(h)}h` : `${Number(h)}h${min}`,
  };
}

// ---------- fotos ----------
/**
 * Foto otimizada (<picture> com AVIF/WebP/JPG) ou placeholder na proporção certa.
 * `img` vem de build/images.js (null quando ainda não existe arquivo).
 */
function foto(item, img, { sizes, prioridade = false, iniciais }) {
  if (!img) {
    return `<div class="foto foto--vazia" style="aspect-ratio:${esc(item.proporcao || '4/5')}" role="img" aria-label="${esc(item.alt)} (foto em breve)">
      <span class="foto__monograma" aria-hidden="true">${esc(iniciais)}</span>
      <span class="foto__aviso" aria-hidden="true">foto em breve</span>
    </div>`;
  }
  const srcset = (fmt) => img.variantes.map((v) => `${v[fmt]} ${v.largura}w`).join(', ');
  const carregamento = prioridade ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<picture class="foto" style="aspect-ratio:${img.largura}/${img.altura}">
      <source type="image/avif" srcset="${srcset('avif')}" sizes="${sizes}">
      <source type="image/webp" srcset="${srcset('webp')}" sizes="${sizes}">
      <img src="${img.fallback}" srcset="${srcset('jpg')}" sizes="${sizes}" width="${img.largura}" height="${img.altura}" alt="${esc(item.alt)}" decoding="async" ${carregamento}>
    </picture>`;
}

/** Monograma editorial inspirado na marca enviada, feito com a tipografia do site. */
function marca(c, classe = '') {
  return `<span class="marca ${classe}" role="img" aria-label="Monograma de ${esc(c.noiva)} e ${esc(c.noivo)}">
    <span class="marca__letras" aria-hidden="true"><span>${esc(c.noiva[0])}</span><span>${esc(c.noivo[0])}</span></span>
    <span class="marca__nomes" aria-hidden="true">${esc(c.noiva)} &amp;<br>${esc(c.noivo)}</span>
  </span>`;
}

function player(c) {
  if (!c.musica?.arquivo) return '';
  return `<div class="musica" data-player>
    <button class="musica__botao" type="button" data-musica-toggle aria-label="Tocar ${esc(c.musica.titulo)}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="musica__play" d="m9 5 10 7-10 7z"/><path class="musica__pause" d="M8 5v14m8-14v14"/></svg>
    </button>
    <span class="musica__legenda">${esc(c.musica.titulo)}${c.musica.artista ? `<small>${esc(c.musica.artista)}</small>` : ''}</span>
    <audio preload="none" data-musica src="${esc(c.musica.arquivo)}"></audio>
    <span class="sr-only" role="status" data-musica-status></span>
  </div>`;
}

/** Reutilizado nas duas páginas, para manter o Pix idêntico. */
function secaoPix(c, qrSvg, pixPayload, chaveExibida) {
  const t = c.textos.presentes;
  return `<div class="pix revelar">
    <div class="pix__cartao">${qrSvg}</div>
    <button type="button" class="botao botao--claro pix__copiar" data-copiar="pix-payload" data-ok="${esc(t.copiado)}" data-erro="${esc(t.erroCopiar)}">
      <svg class="icone icone--copiar" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg>
      <svg class="icone icone--ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
      <span>${esc(t.botaoCopiar)}</span>
    </button>
    <p class="pix__status" role="status" data-status-copiar></p>
    <dl class="pix__dados">
      <div><dt>${esc(t.rotuloChave)}</dt><dd class="pix__chave">${esc(chaveExibida)}</dd></div>
      <div><dt>Recebedor</dt><dd>${esc(c.pix.nome)}</dd></div>
    </dl>
    <textarea id="pix-payload" class="sr-only" readonly tabindex="-1" aria-hidden="true">${esc(pixPayload)}</textarea>
  </div>`;
}

function dadosPix(c) {
  const payload = gerarPayloadPix(c.pix);
  const qrSvg = renderSVG(payload, { ecc: 'M', border: 2, pixelSize: 8, whiteColor: '#F6F0E6', blackColor: '#2B1D14' })
    .replace('<svg ', '<svg role="img" aria-label="QR Code do Pix para presentes" class="pix__qr" ');
  const chave = c.pix.tipo === 'telefone'
    ? normalizarChave('telefone', c.pix.chave).replace(/^\+55(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3')
    : c.pix.chave;
  return { payload, qrSvg, chave };
}

// ---------- seções ----------
export function renderSecoes(c, imagens) {
  const t = c.textos;
  const d = datasFormatadas(c);
  const evento = dataEvento(c);
  const iniciais = c.iniciais;
  const fotoDe = (item) => imagens.get(item.arquivo) || null;

  const { payload: pixPayload, qrSvg, chave: chaveExibida } = dadosPix(c);

  const nav = [
    ['#contagem', 'Contagem'],
    ['#mensagem', 'Recado'],
    ['#pedido', 'O pedido'],
    ['#momentos', 'Momentos'],
    ['#local', 'Local'],
    ['/presentes.html', 'Presentes'],
  ];

  const googleAgenda = (() => {
    const fim = new Date(evento.getTime() + c.duracaoHoras * 3600e3);
    const z = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const p = new URLSearchParams({
      action: 'TEMPLATE',
      text: `Casamento ${c.noiva} & ${c.noivo}`,
      dates: `${z(evento)}/${z(fim)}`,
      location: `${c.local.nome}, ${c.local.endereco}, ${c.local.cidade}`,
    });
    return `https://calendar.google.com/calendar/render?${p}`;
  })();

  return /* html */ `
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="hero tema-escuro" id="inicio">
  <div class="hero__fundo" aria-hidden="true">${esc(c.noiva[0])}<span>&amp;</span>${esc(c.noivo[0])}</div>
  <nav class="nav" aria-label="Seções">
    <a class="nav__marca" href="#inicio" aria-label="Voltar ao início">${marca(c, 'marca--nav')}</a>
    <ul>${nav.map(([href, rotulo]) => `<li><a href="${href}">${rotulo}</a></li>`).join('')}</ul>
  </nav>

  <div class="hero__grade">
    <div class="hero__texto">
      <div class="hero__selo">${marca(c, 'marca--hero')}<span class="hero__selo-legenda" aria-hidden="true">Natal<br>MMXXVII</span></div>
      <p class="hero__frase">${esc(t.heroFrase)}</p>
      <h1 class="hero__nomes">
        <span class="hero__nome">${esc(c.noiva)}</span>
        <span class="hero__e" aria-label="e">&amp;</span>
        <span class="hero__nome hero__nome--2">${esc(c.noivo)}</span>
      </h1>
      <p class="hero__quando">
        <time datetime="${evento.toISOString()}">${esc(d.extenso)}</time>
        <span class="hero__local">${esc(c.local.nome)}, ${esc(c.local.cidade.split(',')[0])}</span>
      </p>
    </div>
    <div class="hero__foto">
      <div class="moldura moldura--cena">
        ${foto(c.fotos.hero, fotoDe(c.fotos.hero), { sizes: '(min-width: 60rem) 40vw, 88vw', prioridade: true, iniciais })}
        <div class="moldura__rodape" aria-hidden="true">
          <span class="moldura__indice">01</span>
          <span>${esc(d.curta)} · ${esc(c.local.cidade.split(',')[0])}</span>
        </div>
      </div>
    </div>
  </div>
  <div class="hero__rodape envelope">
    <a href="#contagem" class="hero__descer">Desça para descobrir <span aria-hidden="true">↓</span></a>
    ${player(c)}
  </div>
</header>

<main id="conteudo">

  <section class="secao contagem" id="contagem" aria-labelledby="contagem-titulo">
    <div class="envelope">
      <h2 class="titulo-secao" id="contagem-titulo">${esc(t.contagem.titulo)}</h2>
      <div class="contagem__grade revelar" data-contagem="${evento.toISOString()}" data-depois="${esc(t.contagem.depois)}" aria-hidden="true">
        <div class="contagem__item"><span class="contagem__num" data-unidade="dias">–</span><span class="contagem__rotulo">dias</span></div>
        <div class="contagem__item"><span class="contagem__num" data-unidade="horas">–</span><span class="contagem__rotulo">horas</span></div>
        <div class="contagem__item"><span class="contagem__num" data-unidade="minutos">–</span><span class="contagem__rotulo">minutos</span></div>
        <div class="contagem__item"><span class="contagem__num" data-unidade="segundos">–</span><span class="contagem__rotulo">segundos</span></div>
      </div>
      <p class="sr-only" data-contagem-leitor>Faltam alguns dias para ${esc(d.extenso)}.</p>
      <p class="contagem__data">${esc(d.semana)}, ${esc(d.extenso)}, às ${esc(d.hora)}</p>
    </div>
  </section>

  <section class="secao mensagem tema-escuro" id="mensagem" aria-labelledby="mensagem-titulo">
    <div class="envelope envelope--estreito">
      <h2 class="titulo-secao" id="mensagem-titulo">${esc(t.mensagem.titulo)}</h2>
      <div class="mensagem__texto revelar">
        ${t.mensagem.paragrafos.map((p) => `<p>${esc(p)}</p>`).join('\n        ')}
      </div>
      <p class="mensagem__assinatura">${esc(t.mensagem.assinatura)}</p>
    </div>
  </section>

  <section class="secao pedido" id="pedido" aria-labelledby="pedido-titulo">
    <div class="envelope">
      <div class="cabeca-secao">
        <h2 class="titulo-secao" id="pedido-titulo">${esc(t.pedido.titulo)}</h2>
        <p class="intro">${esc(t.pedido.intro)}</p>
      </div>
      <ul class="pedido__grade" role="list">
        ${c.fotos.pedido
          .map(
            (item) => `<li class="pedido__item revelar">
          <figure>
            ${foto(item, fotoDe(item), { sizes: '(min-width: 60rem) 30vw, 88vw', iniciais })}
            ${item.legenda ? `<figcaption>${esc(item.legenda)}</figcaption>` : ''}
          </figure>
        </li>`,
          )
          .join('\n        ')}
      </ul>
    </div>

    <div class="cena-paraty" data-cena-paraty>
      <div class="cena-paraty__palco">
        <p class="cena-paraty__palavra" aria-hidden="true">Paraty</p>

        <div class="cena-paraty__quadros" data-cena-quadros>
          ${c.fotos.pedido.slice(0, 3).map((item, i) => `<figure class="cena-paraty__polaroid" data-quadro="${i}">
            <div class="cena-paraty__foto">
              ${foto(item, fotoDe(item), { sizes: '(min-width: 60rem) 24rem, 78vw', iniciais })}
            </div>
            <figcaption>
              <span class="cena-paraty__conta" aria-hidden="true">0${i + 1} / 03</span>
              ${esc(item.legenda || 'Paraty, Rio de Janeiro.')}
            </figcaption>
          </figure>`).join('\n          ')}
        </div>

        <div class="cena-paraty__cartao" data-cena-cartao>
          <p class="cena-paraty__kicker"><span aria-hidden="true">02</span> O pedido · Paraty</p>
          <blockquote class="cena-paraty__citacao">
            <p>“${esc(t.pedido.citacao)}”</p>
          </blockquote>
          <p class="cena-paraty__fonte"><cite>${esc(t.pedido.citacaoFonte)}</cite></p>
          <span class="cena-paraty__regua" aria-hidden="true"></span>
        </div>
      </div>
    </div>
  </section>

  <section class="secao momentos tema-escuro" id="momentos" aria-labelledby="momentos-titulo">
    <div class="envelope">
      <div class="cabeca-secao cabeca-secao--linha">
        <div>
          <h2 class="titulo-secao" id="momentos-titulo">${esc(t.momentos.titulo)}</h2>
          <p class="intro">${esc(t.momentos.intro)}</p>
        </div>
        <div class="momentos__controles">
          <button type="button" class="botao-redondo" data-rolar="-1" aria-controls="momentos-faixa" aria-label="Fotos anteriores">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
          </button>
          <button type="button" class="botao-redondo" data-rolar="1" aria-controls="momentos-faixa" aria-label="Próximas fotos">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>
    </div>
    <ul class="momentos__faixa" id="momentos-faixa" role="list" tabindex="0" aria-label="${esc(t.momentos.titulo)}, role para os lados">
      ${c.fotos.momentos
        .map(
          (item) => `<li class="momentos__item">
        <figure>
          ${foto(item, fotoDe(item), { sizes: '(min-width: 60rem) 26rem, 72vw', iniciais })}
          ${item.legenda ? `<figcaption>${esc(item.legenda)}</figcaption>` : ''}
        </figure>
      </li>`,
        )
        .join('\n      ')}
    </ul>
  </section>

  <section class="secao local" id="local" aria-labelledby="local-titulo">
    <div class="envelope local__grade">
      <h2 class="titulo-secao" id="local-titulo">${esc(t.local.titulo)}</h2>
      <p class="local__data revelar" aria-hidden="true">
        <span class="local__dia">${d.dia}</span>
        <span class="local__mes">${esc(d.mes)}</span>
        <span class="local__ano">${d.ano}</span>
      </p>
      <dl class="local__info">
        <div><dt>Data</dt><dd><time datetime="${c.data}">${esc(d.semana)}, ${esc(d.extenso)}</time></dd></div>
        <div><dt>Horário</dt><dd><time datetime="${c.horario}">${esc(d.hora)}</time></dd></div>
        <div><dt>Local</dt><dd><strong>${esc(c.local.nome)}</strong><br>${esc(c.local.endereco)}<br>${esc(c.local.cidade)}${
          c.local.observacao ? `<span class="local__obs">${esc(c.local.observacao)}</span>` : ''
        }</dd></div>
      </dl>
      <div class="local__acoes">
        <a class="botao" href="${esc(c.local.mapsUrl)}" target="_blank" rel="noopener">${esc(t.local.botaoMapa)}<span class="sr-only"> (abre em nova aba)</span></a>
        <a class="botao botao--contorno" href="/casamento.ics" download="casamento-${esc(c.noiva.toLowerCase())}-${esc(c.noivo.toLowerCase())}.ics">${esc(t.local.botaoCalendario)}</a>
        <a class="link-discreto" href="${esc(googleAgenda)}" target="_blank" rel="noopener">ou adicionar no ${esc(t.local.botaoGoogle)}<span class="sr-only"> (abre em nova aba)</span></a>
      </div>
    </div>
  </section>

  <section class="secao presentes-chamada tema-escuro" id="presentes" aria-labelledby="presentes-titulo">
    <div class="envelope presentes-chamada__grade">
      <div>
        <h2 class="titulo-secao" id="presentes-titulo">${esc(t.presentes.titulo)}</h2>
        ${t.presentes.paragrafos.map((p) => `<p>${esc(p)}</p>`).join('\n        ')}
        <a class="botao botao--claro" href="/presentes.html">${esc(t.presentes.chamada)}</a>
      </div>
      <div class="presentes-chamada__marca" aria-hidden="true">${esc(c.noiva[0])}<span>${esc(c.noivo[0])}</span></div>
    </div>
  </section>

</main>

<footer class="rodape">
  <div class="envelope">
    ${marca(c, 'marca--rodape')}
    <p class="rodape__nomes">${esc(c.noiva)} <span class="hero__e">&amp;</span> ${esc(c.noivo)}</p>
    <p class="rodape__data"><time datetime="${c.data}">${esc(d.curta)}</time></p>
    <p class="rodape__frase">${esc(t.rodape.frase)}</p>
  </div>
</footer>`;
}

/** Página editorial de presentes; sem catálogo obrigatório nem preços. */
export function renderPresentes(c) {
  const t = c.textos.presentes;
  const d = datasFormatadas(c);
  const { payload, qrSvg, chave } = dadosPix(c);
  return /* html */ `
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="pag-presentes__cabecalho tema-escuro">
  <nav class="nav nav--interno" aria-label="Navegação">
    <a class="nav__marca" href="/" aria-label="Voltar ao convite">${marca(c, 'marca--nav')}</a>
    <a class="nav__voltar" href="/">${esc(t.pagina.voltar)} <span aria-hidden="true">↗</span></a>
  </nav>
  <div class="envelope pag-presentes__hero">
    <p class="pag-presentes__kicker">${esc(c.noiva)} &amp; ${esc(c.noivo)} <span aria-hidden="true">/</span> ${esc(d.curta)}</p>
    <h1>${esc(t.pagina.titulo)}</h1>
    <p>${esc(t.pagina.subtitulo)}</p>
    <div class="pag-presentes__selo" aria-hidden="true">${esc(c.noiva[0])} <span>&amp;</span> ${esc(c.noivo[0])}</div>
  </div>
</header>
<main id="conteudo">
  <section class="pag-presentes__convite secao" aria-labelledby="convite-titulo">
    <div class="envelope pag-presentes__convite-grid">
      <h2 class="titulo-secao" id="convite-titulo">${esc(t.pagina.convite)}</h2>
      <p>${esc(t.pagina.conviteTexto)}</p>
    </div>
  </section>
  <section class="pag-presentes__ideias secao" aria-label="Sugestões de presentes">
    <div class="envelope">
      ${t.pagina.secoes.map((s, i) => `<article class="ideia revelar">
        <span class="ideia__indice" aria-hidden="true">0${i + 1}</span>
        <div class="ideia__texto">
          <p class="ideia__detalhe">${esc(s.detalhe)}</p>
          <h2>${esc(s.titulo)}</h2>
          <p>${esc(s.texto)}</p>
        </div>
        <span class="ideia__ornamento" aria-hidden="true">${i === 0 ? '⌂' : i === 1 ? '✳' : '∞'}</span>
      </article>`).join('\n      ')}
    </div>
  </section>
  <section class="secao presentes tema-escuro" id="pix" aria-labelledby="pix-titulo">
    <div class="envelope presentes__grade">
      <div class="presentes__texto">
        <h2 class="titulo-secao" id="pix-titulo">${esc(t.pagina.pixTitulo)}</h2>
        <p>${esc(t.pagina.pixTexto)}</p>
      </div>
      ${secaoPix(c, qrSvg, payload, chave)}
    </div>
  </section>
</main>
<footer class="rodape">
  <div class="envelope">
    ${marca(c, 'marca--rodape')}
    <p class="rodape__nomes">${esc(c.noiva)} <span class="hero__e">&amp;</span> ${esc(c.noivo)}</p>
    <p class="rodape__data">${esc(d.curta)}</p>
    <a class="link-discreto" href="/">${esc(t.pagina.voltar)}</a>
  </div>
</footer>`;
}

/** Meta tags de SEO e compartilhamento (WhatsApp lê og:*). */
export function renderHead(c, baseUrl, pagina = 'inicio') {
  const s = pagina === 'presentes'
    ? { titulo: `Presentes · ${c.noiva} & ${c.noivo}`, descricao: c.textos.presentes.pagina.subtitulo }
    : c.textos.seo;
  const rota = pagina === 'presentes' ? '/presentes.html' : '/';
  const abs = (p) => (baseUrl ? `${baseUrl}${p}` : p);
  return /* html */ `
    <title>${esc(s.titulo)}</title>
    <meta name="description" content="${esc(s.descricao)}">
    ${baseUrl ? `<link rel="canonical" href="${baseUrl}${rota}">` : ''}
    <meta property="og:type" content="website">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:title" content="${esc(s.titulo)}">
    <meta property="og:description" content="${esc(s.descricao)}">
    ${baseUrl ? `<meta property="og:url" content="${baseUrl}${rota}">` : ''}
    <meta property="og:image" content="${abs('/og.jpg')}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${esc(`${c.noiva} & ${c.noivo}`)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(s.titulo)}">
    <meta name="twitter:description" content="${esc(s.descricao)}">
    <meta name="twitter:image" content="${abs('/og.jpg')}">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">`;
}
