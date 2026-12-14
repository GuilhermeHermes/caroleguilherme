# Carol & Guilherme — nosso casamento

Site estático editorial e mobile-first, com convite e uma página separada de presentes, para compartilhar por WhatsApp. Sem login, backend ou banco de dados. O conteúdo editável fica em **um só lugar: `site.config.js`**.

O convite agora usa animações de rolagem: camadas do hero em velocidades diferentes, uma cena editorial de Paraty, fotos com zoom e destaque progressivo, e linhas/títulos que se revelam na página de presentes. Os efeitos são CSS scroll-driven, sem biblioteca de animação; em navegadores sem suporte, o conteúdo fica estático e legível. O texto da cena de Paraty está em `site.config.js` (`textos.pedido.citacao`).

## Como rodar

Requer Node.js 20.19+ ou 22.12+ (preferencialmente 22 LTS) e npm.

```bash
npm install
npm run dev
```

Acesse o endereço mostrado no terminal (normalmente `http://localhost:5173`). O modo dev atualiza automaticamente quando você salva `site.config.js` ou troca uma foto. Para testar a versão de produção:

```bash
npm run build
npm run preview
```

O site pronto fica em `dist/`. `npm test` roda testes do CRC16/Pix, data, HTML e calendário. `node scripts/check-ui.mjs` testa navegador real em 390px e 1440px com o preview iniciado em `http://127.0.0.1:4173` (Chromium instalado).

## Trocar conteúdo e fotos

Abra **`site.config.js`**. Todos os nomes, data, horário, endereço, Google Maps, chave Pix, textos das duas páginas, sugestões de presentes, música, legendas, SEO, fotos e link público ficam nele. Algumas legendas ainda estão marcadas com `[EDITAR]`: personalize antes de enviar o site. A história do pedido já conta o que foi informado: **Paraty (RJ), à noite, depois de jantar**.

### Colocar música

Crie `public/musica/` e coloque um arquivo de áudio que você pode compartilhar (MP3 é a opção mais compatível). Em `site.config.js`, preencha `musica.arquivo: '/musica/nossa-musica.mp3'`, além de título e artista. O controle aparece no topo do convite e a música **só toca quando o convidado aperta play** — áudio automático costuma ser bloqueado pelos navegadores e pode incomodar quem abre o link no WhatsApp. Com o campo vazio, o controle não aparece. A música continua enquanto a pessoa rola o convite, mas, como o site é estático de duas páginas, para ao navegar para `/presentes.html`.

Se a playlist estiver apenas no Spotify/YouTube, um link externo pode ser adicionado em outra iteração; esses serviços não permitem tocar suas faixas livremente em um player HTML próprio. Evite colocar arquivos comerciais sem autorização.

Para adicionar uma foto, coloque o arquivo em **`fotos/`** (na raiz) e, no bloco `fotos` de `site.config.js`, preencha `arquivo: 'minha-foto.jpg'` com o nome exato. Atualize `alt` descrevendo a foto e `legenda` se quiser. Se `arquivo` estiver vazio ou não existir, fica um espaço bonito na proporção definida por `proporcao`, sem imagem quebrada. A foto hero substitui automaticamente o fundo da imagem de preview. O build converte as fotos em formatos **AVIF/WebP/JPG** e tamanhos responsivos. Mais detalhes em `fotos/README.md`.

### Dados importantes antes de publicar

- Confirme que a cerimônia é em **06/09/2027 às 15h30** e que o local e link de mapa estão corretos.
- Confirme a chave Pix em `site.config.js`: tipo **telefone**, `84994820442` (normalizado no QR para `+5584994820442`), recebedor **Guilherme Hermes**, cidade **Macaiba**. O QR agora está na página **`/presentes.html`**. **Nunca publique sem conferir o QR no app do banco.**
- Ajuste os textos de história/legendas e o aviso de local, se necessário; são exemplos. Não há confirmação de presença.
- Na Vercel, `og:image` usa o domínio de produção automaticamente (`VERCEL_PROJECT_PRODUCTION_URL`). Se quiser usar um domínio próprio imediatamente no preview do WhatsApp, informe `url: 'https://meudominio.com.br'` em `site.config.js` e faça novo deploy. Os previews antigos podem ficar em cache no WhatsApp: teste com um link novo ou aguarde a atualização.

## Como conferir o Pix no banco

1. Abra o site no celular e use **Copiar Pix copia e cola**. Cole no app do seu banco em **Pix > Pagar > Pix copia e cola**. **Não conclua o pagamento.** Confira o recebedor, CPF/CNPJ se mostrado pelo banco, instituição e se o valor pode ser escolhido pelo convidado.
2. No app do banco em **Pix > Pagar > Ler QR Code**, escaneie o QR do site aberto em outro celular/computador. Confira os mesmos dados. Alguns bancos não leem um QR na mesma tela; por isso o copia e cola também está disponível.
3. O código faz CRC16-CCITT-FALSE no build e os testes conferem com o vetor conhecido `123456789 → 29B1`. A configuração atual gera CRC **`7F7C`**; qualquer alteração da chave, do nome ou da cidade muda o CRC. `npm test` valida o CRC de novo, mas a conferência com o banco é indispensável: CRC correto **não prova** que a chave pertence ao recebedor esperado.

## Publicar na Vercel

1. Crie um repositório no GitHub e envie estes arquivos (sem `node_modules/`, `dist/` nem `public/img/`; os arquivos gerados são ignorados por `.gitignore`).
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório.
3. Framework Preset: **Vite**; Build Command: `npm run build`; Output Directory: `dist` (a Vercel costuma detectar tudo automaticamente). Nenhuma variável de ambiente obrigatória.
4. Clique em **Deploy**. Depois, abra o link publicado, confira todos os dados e teste o Pix no banco. Por fim, compartilhe o link no WhatsApp: a miniatura será gerada por `og.jpg`.

## Estrutura

```text
site.config.js         ← edite este arquivo para alterar tudo que aparece no site
fotos/                 ← coloque suas fotos originais aqui
index.html             ← convite (esqueleto HTML; conteúdo injetado no build)
presentes.html         ← página editorial de sugestões e Pix
src/styles.css         ← visual (paleta em :root), responsividade e base estática das cenas
src/fonts.css          ← fontes locais com font-display: swap
src/main.js            ← contagem, cópia do Pix, faixa e cenas GSAP/ScrollTrigger
build/pix.js           ← payload Pix BR Code/EMV + CRC16
build/render.js        ← HTML das seções e metatags
build/assets.js        ← fotos responsivas, OG, favicon e .ics
vite.config.js         ← build, recarregamento em dev e validação do Pix
public/                ← arquivos gerados automaticamente; não editar
scripts/check-ui.mjs   ← checagem opcional no Chromium
```

## Animações (GSAP + ScrollTrigger)

O movimento é feito com [GSAP](https://gsap.com/) instalado como dependência local
(`npm install gsap`) — **sem CDN**. Só `src/main.js` importa a lib; o build empacota
apenas o necessário.

- **Hero:** entrada em cascata (selo, frase, nomes, data, retrato) e parallax leve na saída.
- **Cena de Paraty:** no desktop (≥ 900px) a seção é pinada por cerca de **um
  viewport** de rolagem e três quadros (fotos de `fotos.pedido`) se sucedem em
  passos curtos *scrubbed* — cada quadro entra quando o anterior sai, junto com a
  palavra "Paraty" e o cartão com a citação real do pedido. Não há autoplay: a
  troca segue o scroll. No mobile não há pin: os três quadros aparecem na colagem
  do CSS e entram em sequência curta.
- **Presentes:** entrada editorial do cabeçalho, selo com parallax e ideias em sequência.

Regras ao editar:

1. Todo o movimento vive dentro de `gsap.matchMedia()`; ao mudar de breakpoint o
   GSAP desfaz os estilos inline e o CSS volta a valer (sem lixo no layout).
2. `prefers-reduced-motion: reduce` desliga tudo: a página fica estática e completa.
3. O CSS em `src/styles.css` é a **base sem JS**: nada de conteúdo começa invisível
   por padrão. Se adicionar uma cena, garanta que ela seja legível sem GSAP.
4. Não use `ScrollTrigger` para sequestrar o scroll da página (nem `normalizeScroll`):
   só pin local da cena, como em `.cena-paraty`.
5. Ao mudar alturas ou textos do hero ou da cena, chame `ScrollTrigger.refresh()`
   (o carregamento de fontes já dispara um refresh).

## Próximas iterações possíveis

- Substituir placeholders pelas fotos e lapidar as legendas com histórias reais do casal.
- Acrescentar dicas de hospedagem, estacionamento e dress code, se quiserem.
- Quando tiverem o arquivo vetorial da logo (SVG/AI/PDF), substituir o monograma tipográfico adaptado por uma reprodução fiel.
- Trocar a frase final por um verso especial para vocês.
- Ajustar a capa de compartilhamento depois de escolher a foto do hero.
- Conferir o layout no celular dos dois e validar cor/recortes das fotos escolhidas.
