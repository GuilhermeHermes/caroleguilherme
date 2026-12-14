import { defineConfig } from 'vite';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gerarArquivos } from './build/assets.js';
import { renderHead, renderSecoes, renderPresentes } from './build/render.js';
import { gerarPayloadPix, validarCrc } from './build/pix.js';

const CONFIG = path.resolve(import.meta.dirname, 'site.config.js');

/** Importa o config sem cache (para o dev recarregar a cada edição). */
async function lerConfig() {
  const mod = await import(`${pathToFileURL(CONFIG).href}?t=${Date.now()}`);
  return mod.default;
}

/** URL absoluta do site: config.url > domínio de produção da Vercel > vazio. */
function urlBase(c) {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (c.url || (vercel ? `https://${vercel}` : '')).replace(/\/$/, '');
}

/**
 * Plugin do site: lê site.config.js, gera fotos/OG/favicon/.ics e injeta
 * o HTML das seções no index.html (marcadores <!--HEAD--> e <!--SECOES-->).
 */
function casamento() {
  let imagens = new Map();
  let config;

  async function preparar() {
    config = await lerConfig();
    const payload = gerarPayloadPix(config.pix);
    if (!validarCrc(payload)) throw new Error('Pix: CRC16 inválido — confira site.config.js');
    imagens = await gerarArquivos(config, urlBase(config));
  }

  return {
    name: 'casamento',
    async buildStart() {
      await preparar();
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const pagina = ctx.path?.startsWith('/presentes') ? 'presentes' : 'inicio';
        return html
          .replace('<!--HEAD-->', renderHead(config, urlBase(config), pagina))
          .replace('<!--SECOES-->', pagina === 'presentes' ? renderPresentes(config) : renderSecoes(config, imagens));
      },
    },
    configureServer(server) {
      server.watcher.add([CONFIG, path.resolve(import.meta.dirname, 'fotos')]);
      const recarregar = async (arquivo) => {
        if (arquivo === CONFIG || arquivo.includes(`${path.sep}fotos${path.sep}`)) {
          try {
            await preparar();
            server.ws.send({ type: 'full-reload' });
          } catch (e) {
            server.config.logger.error(e.message);
          }
        }
      };
      server.watcher.on('change', recarregar);
      server.watcher.on('add', recarregar);
    },
  };
}

export default defineConfig({
  plugins: [casamento()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        inicio: path.resolve(import.meta.dirname, 'index.html'),
        presentes: path.resolve(import.meta.dirname, 'presentes.html'),
      },
    },
  },
});
