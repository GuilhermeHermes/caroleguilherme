/**
 * Comportamentos da página:
 *  1. contagem regressiva
 *  2. botão "Copiar Pix copia e cola"
 *  3. setas da faixa "Nossos momentos"
 *  4. cenas de scroll com GSAP + ScrollTrigger (hero, Paraty, presentes)
 *  5. trilha sonora opcional (somente após clique)
 *
 * GSAP é dependência local (npm), sem CDN. Todo o movimento é aprimoramento:
 * com prefers-reduced-motion ou sem JS, o CSS deixa a página estática e legível.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './fonts.css';
import './styles.css';

gsap.registerPlugin(ScrollTrigger);

const reduzMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 1. Contagem regressiva ----------
function iniciarContagem() {
  const raiz = document.querySelector('[data-contagem]');
  if (!raiz) return;
  const alvo = new Date(raiz.dataset.contagem).getTime();
  const campos = Object.fromEntries(
    [...raiz.querySelectorAll('[data-unidade]')].map((el) => [el.dataset.unidade, el]),
  );
  const leitor = document.querySelector('[data-contagem-leitor]');
  const dois = (n) => String(n).padStart(2, '0');
  let timer;

  function tick() {
    const restante = Math.max(0, alvo - Date.now());
    const s = Math.ceil(restante / 1000);
    const valores = {
      dias: Math.floor(s / 86400),
      horas: dois(Math.floor((s % 86400) / 3600)),
      minutos: dois(Math.floor((s % 3600) / 60)),
      segundos: dois(s % 60),
    };
    for (const [k, el] of Object.entries(campos)) {
      if (el.textContent !== String(valores[k])) el.textContent = valores[k];
    }
    if (restante === 0) {
      clearInterval(timer);
      raiz.insertAdjacentHTML('afterend', `<p class="contagem__fim">${raiz.dataset.depois}</p>`);
      if (leitor) leitor.textContent = raiz.dataset.depois;
    }
  }

  // Texto para leitores de tela (o painel visual é aria-hidden para não "tagarelar" a cada segundo)
  if (leitor) {
    const dias = Math.ceil((alvo - Date.now()) / 86400e3);
    if (dias > 0) leitor.textContent = `Faltam ${dias} ${dias === 1 ? 'dia' : 'dias'} para o casamento.`;
  }

  tick();
  if (Date.now() < alvo) timer = setInterval(tick, 1000);
}

// ---------- 2. Copiar Pix ----------
function iniciarCopiaPix() {
  const botao = document.querySelector('[data-copiar]');
  const status = document.querySelector('[data-status-copiar]');
  if (!botao || !status) return;
  const fonte = document.getElementById(botao.dataset.copiar);
  let limpar;
  let ultimaMensagem = '';

  function avisar(mensagem, ok) {
    // VoiceOver ignora mensagens idênticas repetidas: alterna um espaço invisível
    if (mensagem === ultimaMensagem) mensagem += '\u00A0';
    ultimaMensagem = mensagem;
    status.textContent = mensagem;
    botao.dataset.estado = ok ? 'ok' : 'erro';
    clearTimeout(limpar);
    limpar = setTimeout(() => {
      status.textContent = '';
      delete botao.dataset.estado;
    }, 2500);
  }

  botao.addEventListener('click', async () => {
    const texto = fonte.value.trim();
    try {
      await navigator.clipboard.writeText(texto);
      avisar(botao.dataset.ok, true);
    } catch {
      // Último recurso (ex.: navegador embutido de alguns apps)
      try {
        fonte.removeAttribute('aria-hidden');
        fonte.focus();
        fonte.select();
        const ok = document.execCommand('copy');
        fonte.setAttribute('aria-hidden', 'true');
        botao.focus();
        avisar(ok ? botao.dataset.ok : botao.dataset.erro, ok);
      } catch {
        avisar(botao.dataset.erro, false);
      }
    }
  });
}

// ---------- 3. Faixa de fotos ----------
function iniciarFaixa() {
  const faixa = document.getElementById('momentos-faixa');
  if (!faixa) return;
  document.querySelectorAll('[data-rolar]').forEach((botao) => {
    botao.addEventListener('click', () => {
      const item = faixa.querySelector('.momentos__item');
      const passo = item ? item.getBoundingClientRect().width + 24 : faixa.clientWidth * 0.8;
      faixa.scrollBy({ left: passo * Number(botao.dataset.rolar), behavior: reduzMovimento() ? 'auto' : 'smooth' });
    });
  });

  const [anterior, proximo] = document.querySelectorAll('[data-rolar]');
  const atualizar = () => {
    const max = faixa.scrollWidth - faixa.clientWidth - 2;
    anterior.setAttribute('aria-disabled', String(faixa.scrollLeft <= 2));
    proximo.setAttribute('aria-disabled', String(faixa.scrollLeft >= max));
  };
  faixa.addEventListener('scroll', () => requestAnimationFrame(atualizar), { passive: true });
  addEventListener('resize', atualizar);
  atualizar();
}

// ---------- 5. Música: o arquivo só é buscado após o clique ----------
function iniciarMusica() {
  const player = document.querySelector('[data-player]');
  if (!player) return;
  const botao = player.querySelector('[data-musica-toggle]');
  const audio = player.querySelector('[data-musica]');
  const status = player.querySelector('[data-musica-status]');
  const nome = botao.getAttribute('aria-label').replace(/^Tocar /, '');

  function atualizar() {
    const tocando = !audio.paused;
    player.dataset.tocando = String(tocando);
    botao.setAttribute('aria-label', `${tocando ? 'Pausar' : 'Tocar'} ${nome}`);
    status.textContent = tocando ? `${nome} tocando` : `${nome} pausada`;
  }

  botao.addEventListener('click', async () => {
    if (!audio.paused) { audio.pause(); return; }
    try { await audio.play(); }
    catch { status.textContent = 'Não foi possível tocar a música. Verifique o arquivo.'; }
  });
  audio.addEventListener('play', atualizar);
  audio.addEventListener('pause', atualizar);
  audio.addEventListener('ended', atualizar);
}

// ---------- 4. Cenas de scroll (GSAP + ScrollTrigger) ----------
// Desktop: a seção de Paraty é pinada por ~1 viewport e três quadros
// se sucedem em passos curtos, com scrub (sem autoplay).
// Mobile: sem pin, só entradas leves. Tudo desfeito em breakpoint/reduced-motion
// pelo gsap.matchMedia, sem sequestrar o scroll da página.
function iniciarCenas() {
  if (reduzMovimento()) return;

  const mm = gsap.matchMedia();

  // Entrada do hero + profundidade ao sair de cena (todas as larguras).
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.hero__selo', { y: 24, opacity: 0, duration: .8 })
    .from('.hero__frase', { y: 24, opacity: 0, duration: .8 }, '-=.55')
    .from('.hero__nomes', { y: 36, opacity: 0, duration: 1.1 }, '-=.6')
    .from('.hero__quando', { y: 20, opacity: 0, duration: .8 }, '-=.7')
    .from('.hero__foto .moldura--cena', { y: 42, opacity: 0, duration: 1.2 }, '-=1');

  gsap.to('.hero__texto', {
    y: -60, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero__foto', {
    y: 36, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero__fundo', {
    y: 90, opacity: .02, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  // Desktop: pin curto da cena de Paraty — cerca de um viewport de rolagem —
  // com três quadros que se sucedem em passos claros (scrubbed, sem autoplay).
  mm.add('(min-width: 900px)', () => {
    const palco = document.querySelector('.cena-paraty__palco');
    const quadros = document.querySelector('[data-cena-quadros]');
    const frames = gsap.utils.toArray('.cena-paraty__quadros .cena-paraty__polaroid');
    if (!palco || !quadros || frames.length < 2) return;

    quadros.classList.add('is-deck');
    frames.slice(1).forEach((f) => gsap.set(f, { opacity: 0 }));
    frames[0].style.zIndex = 3;

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.cena-paraty',
        start: 'top top',
        // Curto de propósito: ~1 viewport de scroll para a cena inteira.
        end: () => `+=${Math.round(innerHeight * 1.05)}`,
        pin: palco,
        scrub: .6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // Abertura — palavra, cartão, régua e o primeiro quadro assentam juntos.
    tl.fromTo('.cena-paraty__palavra',
        { yPercent: 8, scale: .96 }, { yPercent: 0, scale: 1, duration: .6, ease: 'power2.out' }, 0)
      .fromTo('.cena-paraty__cartao', { y: 34 }, { y: 0, duration: .5, ease: 'power2.out' }, 0)
      .fromTo('.cena-paraty__regua', { scaleX: .2 }, { scaleX: 1, duration: .4, ease: 'power2.out' }, .08)
      .fromTo(frames[0],
        { y: 30, rotation: -7, scale: .96 },
        { y: 0, rotation: -2.4, scale: 1, duration: .6, ease: 'power2.out' }, 0);

    // Passos seguintes: cada quadro sai e o próximo entra no lugar.
    const passo = .8;
    frames.forEach((atual, i) => {
      if (!i) return;
      const at = passo * i;
      tl.to(frames[i - 1], {
        y: -40, rotation: i === 1 ? -7 : 6, scale: .94, opacity: 0,
        duration: .5, ease: 'power1.in',
      }, at - .15)
        .fromTo(atual,
          { y: 52, rotation: i === 1 ? 6 : -4, scale: .95, opacity: 0 },
          { y: 0, rotation: i === 1 ? 1.8 : -1.2, scale: 1, opacity: 1, duration: .55, ease: 'power2.out' }, at);

      if (i === 1) {
        tl.to('.cena-paraty__palavra', { xPercent: -10, duration: .6 }, at);
      }
      if (i === 2) {
        tl.to('.cena-paraty__palavra', { xPercent: -20, opacity: .07, duration: .6 }, at)
          .to('.cena-paraty__cartao', { y: -14, duration: .6 }, at);
      }
    });

    return () => {
      quadros.classList.remove('is-deck');
      frames.forEach((f, i) => { f.style.zIndex = ''; if (i) f.style.opacity = ''; });
    };
  });

  // Mobile: sem pin. Os três quadros ficam empilhados na colagem do CSS e
  // entram em sequência curta, sem prender a rolagem.
  mm.add('(max-width: 899.98px)', () => {
    gsap.from('.cena-paraty__cartao', {
      y: 40, opacity: 0, duration: .8, ease: 'power3.out',
      scrollTrigger: { trigger: '.cena-paraty', start: 'top 80%' },
    });
    gsap.from('.cena-paraty__quadros .cena-paraty__polaroid', {
      y: 30, opacity: 0, duration: .7, stagger: .1, ease: 'power3.out',
      scrollTrigger: { trigger: '.cena-paraty', start: 'top 74%' },
    });
    gsap.to('.cena-paraty__palavra', {
      yPercent: -14, ease: 'none',
      scrollTrigger: { trigger: '.cena-paraty', start: 'top bottom', end: 'bottom top', scrub: true },
    });
    return () => {};
  });

  // Presentes: entrada editorial + ideias em sequência (sem empilhar efeitos).
  if (document.querySelector('.pag-presentes__cabecalho')) {
    gsap.from('.pag-presentes__kicker', { y: 18, opacity: 0, duration: .7, ease: 'power3.out', delay: .08 });
    gsap.from('.pag-presentes__hero h1', { y: 34, opacity: 0, duration: .9, ease: 'power3.out', delay: .16 });
    gsap.from('.pag-presentes__hero > p:last-of-type', { y: 24, opacity: 0, duration: .8, ease: 'power3.out', delay: .28 });
    gsap.to('.pag-presentes__selo', {
      y: -90, rotation: -5, ease: 'none',
      scrollTrigger: { trigger: '.pag-presentes__cabecalho', start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.utils.toArray('.ideia').forEach((el) => {
      gsap.from(el.querySelectorAll('.ideia__indice, h2, .ideia__ornamento'), {
        y: 26, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 82%' },
      });
    });
  }

  // Fontes mudam a altura do layout: recalcula os triggers ao carregar.
  document.fonts?.ready?.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

iniciarContagem();
iniciarCopiaPix();
iniciarFaixa();
iniciarCenas();
iniciarMusica();
