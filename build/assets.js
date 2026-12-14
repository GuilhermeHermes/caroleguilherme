/**
 * Gera os arquivos derivados em /public a cada build (e no dev):
 *  - fotos otimizadas (AVIF/WebP/JPG em vários tamanhos)  -> public/img/
 *  - imagem de preview do WhatsApp/Open Graph (1200x630)   -> public/og.jpg
 *  - favicon com as iniciais                               -> public/favicon.svg, apple-touch-icon.png
 *  - convite de calendário                                 -> public/casamento.ics
 *
 * Esses arquivos são gerados: não edite à mão (estão no .gitignore).
 */
import fs from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import opentype from 'opentype.js';
import { dataEvento, datasFormatadas } from './render.js';

const require = createRequire(import.meta.url);
const RAIZ = path.resolve(import.meta.dirname, '..');
const PASTA_FOTOS = path.join(RAIZ, 'fotos');
const PUBLIC = path.join(RAIZ, 'public');
const LARGURAS = [480, 800, 1200, 1600];

const COR = { escuro: '#2B1D14', medio: '#5A3E2B', dourado: '#C9A66B', creme: '#F6F0E6' };

// ---------- fotos ----------
function arquivosReferenciados(c) {
  const lista = [c.fotos.hero, ...c.fotos.pedido, ...c.fotos.momentos];
  return [...new Set(lista.map((f) => f.arquivo).filter(Boolean))];
}

/** Retorna Map(nomeArquivo -> { largura, altura, fallback, variantes[] }). */
export async function processarFotos(c) {
  const mapa = new Map();
  const destino = path.join(PUBLIC, 'img');
  await fs.mkdir(destino, { recursive: true });

  for (const arquivo of arquivosReferenciados(c)) {
    const origem = path.join(PASTA_FOTOS, arquivo);
    if (!existsSync(origem)) {
      console.warn(`[fotos] "${arquivo}" não encontrado em /fotos — usando placeholder.`);
      continue;
    }
    // .rotate() aplica a orientação EXIF (fotos de celular)
    const meta = await sharp(origem).rotate().metadata();
    const giro = (meta.orientation || 1) >= 5;
    const largura = giro ? meta.height : meta.width;
    const altura = giro ? meta.width : meta.height;
    const base = path.parse(arquivo).name.replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
    const mtime = statSync(origem).mtimeMs;

    const larguras = LARGURAS.filter((w) => w < largura).concat(Math.min(largura, 2000));
    const variantes = [];
    for (const w of [...new Set(larguras)]) {
      const v = { largura: w };
      for (const fmt of ['avif', 'webp', 'jpg']) {
        const nome = `${base}-${w}.${fmt}`;
        const saida = path.join(destino, nome);
        v[fmt] = `/img/${nome}`;
        if (existsSync(saida) && statSync(saida).mtimeMs >= mtime) continue; // cache
        const img = sharp(origem).rotate().resize({ width: w, withoutEnlargement: true });
        if (fmt === 'avif') await img.avif({ quality: 52, effort: 4 }).toFile(saida);
        else if (fmt === 'webp') await img.webp({ quality: 76 }).toFile(saida);
        else await img.jpeg({ quality: 78, mozjpeg: true }).toFile(saida);
      }
      variantes.push(v);
    }
    const media = variantes.find((v) => v.largura >= 800) || variantes.at(-1);
    mapa.set(arquivo, { largura, altura, variantes, fallback: media.jpg, origem });
  }
  return mapa;
}

// ---------- texto em curvas (para o OG/favicon não depender de fontes instaladas) ----------
let fontes;
function carregarFontes() {
  if (fontes) return fontes;
  const ler = (f) => {
    const buf = require('node:fs').readFileSync(require.resolve(`@fontsource/cormorant-garamond/files/${f}`));
    return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  };
  fontes = {
    regular: ler('cormorant-garamond-latin-500-normal.woff'),
    italico: ler('cormorant-garamond-latin-400-italic.woff'),
  };
  return fontes;
}

/** Path SVG de um texto centralizado em x, com espaçamento opcional entre letras. */
function textoSvg(fonte, texto, { x, y, tamanho, cor, espaco = 0, alinhar = 'meio' }) {
  const largura = fonte.getAdvanceWidth(texto, tamanho) + espaco * (texto.length - 1);
  let cursor = alinhar === 'meio' ? x - largura / 2 : x;
  let d = '';
  for (const ch of texto) {
    d += fonte.getPath(ch, cursor, y, tamanho).toPathData(2);
    cursor += fonte.getAdvanceWidth(ch, tamanho) + espaco;
  }
  return `<path d="${d}" fill="${cor}"/>`;
}

function filete(cx, y, meia, cor) {
  return `<g stroke="${cor}" stroke-width="1.5" fill="none">
    <line x1="${cx - meia}" y1="${y}" x2="${cx - 10}" y2="${y}"/>
    <line x1="${cx + 10}" y1="${y}" x2="${cx + meia}" y2="${y}"/>
    <path d="M${cx} ${y - 5} L${cx + 5} ${y} L${cx} ${y + 5} L${cx - 5} ${y} Z" fill="${cor}" stroke="none"/>
  </g>`;
}

// ---------- imagem de compartilhamento ----------
async function gerarOg(c, imagens) {
  const { regular, italico } = carregarFontes();
  const d = datasFormatadas(c);
  const W = 1200, H = 630;
  const hero = imagens.get(c.fotos.hero.arquivo);
  const temFoto = Boolean(hero);
  const cx = temFoto ? 380 : W / 2;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="100%" height="100%" fill="${COR.escuro}"/>
    <rect x="28" y="28" width="${W - 56}" height="${H - 56}" fill="none" stroke="${COR.dourado}" stroke-opacity=".55"/>
    ${textoSvg(italico, c.textos.heroFrase, { x: cx, y: 170, tamanho: 40, cor: COR.dourado })}
    ${textoSvg(regular, c.noiva, { x: cx, y: 285, tamanho: 112, cor: COR.creme })}
    ${textoSvg(italico, '&', { x: cx, y: 368, tamanho: 76, cor: COR.dourado })}
    ${textoSvg(regular, c.noivo, { x: cx, y: 465, tamanho: 112, cor: COR.creme })}
    ${filete(cx, 505, 120, COR.dourado)}
    ${textoSvg(regular, d.curta, { x: cx, y: 560, tamanho: 34, cor: COR.creme, espaco: 6 })}
  </svg>`;

  let img = sharp(Buffer.from(svg));
  if (temFoto) {
    const foto = await sharp(hero.origem).rotate().resize(460, 574, { fit: 'cover' }).toBuffer();
    img = sharp(await img.png().toBuffer()).composite([{ input: foto, left: W - 28 - 460 - 28, top: 28 }]);
  }
  await img.jpeg({ quality: 85, mozjpeg: true }).toFile(path.join(PUBLIC, 'og.jpg'));
}

// ---------- favicon ----------
async function gerarFavicon(c) {
  const { italico } = carregarFontes();
  const ini = c.iniciais.replace(/\s/g, '');
  const caminho = (tam, s) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tam} ${tam}">
      <rect width="${tam}" height="${tam}" rx="${s ? tam * 0.18 : 0}" fill="${COR.escuro}"/>
      ${textoSvg(italico, ini, { x: tam / 2, y: tam * 0.66, tamanho: tam * 0.5, cor: COR.dourado })}
    </svg>`;
  await fs.writeFile(path.join(PUBLIC, 'favicon.svg'), caminho(64, true));
  await sharp(Buffer.from(caminho(180, false))).png().toFile(path.join(PUBLIC, 'apple-touch-icon.png'));
}

// ---------- calendário (.ics) ----------
function gerarIcs(c, baseUrl) {
  const inicio = dataEvento(c);
  const fim = new Date(inicio.getTime() + c.duracaoHoras * 3600e3);
  const z = (x) => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const escIcs = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Casamento//pt-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:casamento-${c.data}-${c.noiva}-${c.noivo}@convite`.toLowerCase(),
    `DTSTAMP:${z(new Date())}`,
    `DTSTART:${z(inicio)}`,
    `DTEND:${z(fim)}`,
    `SUMMARY:${escIcs(`Casamento ${c.noiva} & ${c.noivo}`)}`,
    `LOCATION:${escIcs(`${c.local.nome}, ${c.local.endereco}, ${c.local.cidade}`)}`,
    `DESCRIPTION:${escIcs(`Mapa: ${c.local.mapsUrl}${baseUrl ? `\nSite: ${baseUrl}` : ''}`)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:Amanhã é o casamento!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  // RFC 5545: linhas com no máximo 75 octetos, continuadas com espaço
  const dobrar = (l) => {
    const partes = [];
    let atual = '';
    for (const ch of l) {
      if (Buffer.byteLength(atual + ch) > (partes.length ? 74 : 75)) {
        partes.push(atual);
        atual = '';
      }
      atual += ch;
    }
    partes.push(atual);
    return partes.join('\r\n ');
  };
  return linhas.map(dobrar).join('\r\n') + '\r\n';
}

export async function gerarArquivos(c, baseUrl) {
  await fs.mkdir(PUBLIC, { recursive: true });
  const imagens = await processarFotos(c);
  await Promise.all([
    gerarOg(c, imagens),
    gerarFavicon(c),
    fs.writeFile(path.join(PUBLIC, 'casamento.ics'), gerarIcs(c, baseUrl)),
  ]);
  return imagens;
}
