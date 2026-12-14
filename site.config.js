/**
 * ============================================================
 *  CONFIGURAÇÃO DO SITE — edite só este arquivo.
 * ============================================================
 *  Tudo que aparece no site (nomes, data, textos, links, Pix, fotos)
 *  vem daqui. Depois de salvar, o `npm run dev` recarrega sozinho.
 *
 *  Textos com várias linhas: use um array de parágrafos.
 *  Campos marcados com [EDITAR] ainda são placeholders.
 */

export default {
  // ---------- O casal ----------
  noiva: 'Carol',
  noivo: 'Guilherme',
  iniciais: 'C&G', // usado no favicon e no rodapé

  // ---------- Música (opcional; só começa depois que o convidado apertar play) ----------
  // Coloque um MP3/OGG seu em /public/musica e informe o caminho abaixo.
  // Deixe arquivo vazio para esconder o player. Use áudio que você pode compartilhar.
  musica: {
    arquivo: '', // exemplo: '/musica/nossa-musica.mp3'
    titulo: 'Nossa trilha sonora',
    artista: '', // nome da música/artista, opcional
  },

  // ---------- Data e hora ----------
  // Formato ISO: AAAA-MM-DD e HH:MM (24h). Fuso de Natal = -03:00 (sem horário de verão).
  data: '2027-09-06',
  horario: '15:30',
  fuso: '-03:00',
  duracaoHoras: 6, // duração do evento, usada no arquivo de calendário

  // ---------- Local ----------
  local: {
    nome: 'Lótus Recepções',
    endereco: 'Av. Tropical, 170 - Pitimbu',
    cidade: 'Natal - RN, 59066-360',
    mapsUrl:
      'https://maps.google.com/maps?udm&fvr=1&pvq=Cg0vZy8xMXBkcjkzeWtiIhMKDUVzcGHDp28gbG90dXMQAhgDiQGvIwM8FYRr1A&lqi=Cg1Fc3Bhw6dvIGxvdHVzSKrsx_SytYCACFoVEAAQARgBIg1lc3Bhw6dvIGxvdHVzkgELZXZlbnRfdmVudWWaASRDaGREU1VoTk1HOW5TMFZKUTBGblRVTjNiemx1YUdsM1JSQUL6AQQIchAt&vet=10CAAQoqAOahcKEwiAwM7Z-NKYAxUAAAAAHQAAAAAQCg..i&cs=1&um=1&ie=UTF-8&fb=1&gl=br&sa=X&ftid=0x7b25505902cda65:0xd46b84153c0323af',
    observacao: 'Cerimônia e recepção no mesmo lugar.', // [EDITAR] ou deixe '' para esconder
  },

  // ---------- Pix (presentes) ----------
  pix: {
    // Tipos aceitos: 'telefone' | 'cpf' | 'cnpj' | 'email' | 'aleatoria'
    // Telefone é convertido automaticamente para o formato +55DDDNUMERO exigido pelo Pix.
    tipo: 'telefone',
    chave: '84994820442',
    nome: 'Guilherme Hermes', // até 25 caracteres, sem acento de preferência
    cidade: 'Macaiba', // até 15 caracteres, sem acento de preferência
  },

  // ---------- Endereço público do site ----------
  // Necessário para o preview no WhatsApp (a imagem precisa de URL absoluta).
  // Na Vercel, se ficar vazio, usamos o domínio de produção automaticamente.
  url: '',

  // ---------- Textos ----------
  textos: {
    seo: {
      titulo: 'Carol & Guilherme · 6 de setembro de 2027',
      descricao:
        'Vamos nos casar! Data, local, contagem regressiva e presentes. Esperamos você em Natal.',
    },

    heroFrase: 'Vamos nos casar',

    contagem: {
      titulo: 'Faltam',
      depois: 'Chegou o grande dia.', // aparece quando a contagem zera
    },

    mensagem: {
      titulo: 'Para quem vem celebrar com a gente',
      paragrafos: [
        'Entre tantos dias que já vivemos juntos, este vai ser o mais bonito, e ele só fica completo com você por perto.',
        'Preparamos este cantinho para reunir tudo o que você precisa saber sobre o grande dia. Guarde a data, venha com o coração leve e prepare-se para dançar.',
      ],
      assinatura: 'Com carinho, Carol & Guilherme',
    },

    pedido: {
      titulo: 'O pedido',
      intro:
        'Foi em Paraty, no Rio de Janeiro. À noite, depois de jantar, veio o pedido — e com ele um novo capítulo da nossa história.',
      // Citação que aparece na cena escura da seção "O pedido".
      citacao: 'Depois do jantar, numa noite em Paraty, veio a pergunta que mudou tudo.',
      citacaoFonte: 'Paraty, Rio de Janeiro — a noite do pedido',
    },

    momentos: {
      titulo: 'Nossos momentos',
      intro: 'Pedaços da estrada até aqui. Deslize para ver mais.',
    },

    local: {
      titulo: 'Quando e onde',
      botaoMapa: 'Ver no mapa',
      botaoCalendario: 'Adicionar ao calendário',
      botaoGoogle: 'Google Agenda',
    },

    presentes: {
      titulo: 'Presentes',
      paragrafos: [
        'A sua presença já é um presente. Se quiser celebrar esse começo com um carinho a mais, reunimos algumas ideias, sem lista fechada e sem obrigação.',
      ],
      chamada: 'Conhecer as ideias de presentes',
      pagina: {
        titulo: 'Um gesto seu, um pedaço da nossa história',
        subtitulo: 'Presentear é deixar uma lembrança. O que vier com afeto encontra lugar na nossa casa e na nossa vida.',
        convite: 'Escolha com liberdade',
        conviteTexto: 'Não existe valor certo nem uma lista para cumprir. Se algo fez você pensar na gente, isso já é um começo bonito.',
        secoes: [
          {
            titulo: 'Para a casa que vem aí',
            texto: 'Coisas que transformam rotina em ritual: uma louça para reunir gente à mesa, uma manta para os domingos, uma luminária, uma planta, ou aquele objeto que deixa a casa com cara de lar.',
            detalhe: 'Casa, mesa e pequenos rituais',
          },
          {
            titulo: 'Com a sua assinatura',
            texto: 'Uma lembrança escolhida por você, feita à mão, garimpada, escrita ou encomendada. Pode ser um livro com dedicatória, uma receita de família, uma peça de alguém que você admira. Adoramos presentes que contam uma história.',
            detalhe: 'O que só você escolheria',
          },
          {
            titulo: 'Para viver juntos',
            texto: 'Uma experiência também vira memória: um jantar, uma viagem, um passeio, algo que nos faça descobrir um lugar novo ou revisitar um lugar querido.',
            detalhe: 'Memórias para criar',
          },
        ],
        pixTitulo: 'Se preferir, um Pix',
        pixTexto: 'Também deixamos nosso Pix à disposição. O valor é livre e vai nos ajudar a dar forma aos nossos próximos capítulos. O mais importante é ter você com a gente.',
        voltar: 'Voltar ao convite',
      },
      botaoCopiar: 'Copiar Pix copia e cola',
      copiado: 'Copiado! Agora é só colar no app do banco.',
      erroCopiar: 'Não deu para copiar. Selecione a chave abaixo e copie manualmente.',
      rotuloChave: 'Chave Pix (celular)',
    },

    rodape: {
      frase: 'Que seja doce, que seja leve, que seja para sempre.',
    },
  },

  // ---------- Fotos ----------
  // Coloque os arquivos originais (jpg/png/webp) na pasta /fotos na raiz do projeto
  // e escreva só o nome do arquivo em `arquivo`. O build gera AVIF/WebP em vários
  // tamanhos e descobre largura/altura sozinho.
  // Sem `arquivo` (ou arquivo inexistente), aparece um placeholder elegante
  // na proporção indicada em `proporcao` (largura/altura).
  fotos: {
    hero: { arquivo: '', alt: 'Carol e Guilherme abraçados, sorrindo', proporcao: '4/5' },

    // Galeria 1 — O pedido (layout editorial: 1 grande + 2 menores, depois alterna)
    pedido: [
      { arquivo: '', alt: '[EDITAR] Foto da noite em Paraty', legenda: 'Paraty, Rio de Janeiro.', proporcao: '4/5' },
      { arquivo: '', alt: '[EDITAR] Foto do pedido', legenda: 'Depois do jantar, o pedido.', proporcao: '1/1' },
      { arquivo: '', alt: '[EDITAR] Foto do casal em Paraty', legenda: 'Uma noite para guardar.', proporcao: '3/4' },
    ],

    // Galeria 2 — Nossos momentos (faixa horizontal com rolagem)
    momentos: [
      { arquivo: '', alt: '[EDITAR] Descrição da foto', legenda: 'Primeira viagem juntos', proporcao: '3/4' },
      { arquivo: '', alt: '[EDITAR] Descrição da foto', legenda: 'Domingo qualquer', proporcao: '4/5' },
      { arquivo: '', alt: '[EDITAR] Descrição da foto', legenda: 'Praia de Pipa', proporcao: '2/3' },
      { arquivo: '', alt: '[EDITAR] Descrição da foto', legenda: 'Aniversário de namoro', proporcao: '3/4' },
      { arquivo: '', alt: '[EDITAR] Descrição da foto', legenda: 'A casa nova', proporcao: '4/5' },
    ],
  },
};
