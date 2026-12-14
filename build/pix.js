/**
 * Gera o payload do Pix estático (BR Code, padrão EMV® QRCPS-MPM do Banco Central).
 * Sem valor definido: o convidado digita o valor no app do banco.
 *
 * Referência: Manual de Padrões para Iniciação do Pix (BCB), anexo "BR Code".
 */

/** Campo EMV: ID (2 dígitos) + tamanho (2 dígitos) + valor. */
function campo(id, valor) {
  const tamanho = String(valor.length).padStart(2, '0');
  if (valor.length > 99) throw new Error(`Pix: campo ${id} passou de 99 caracteres.`);
  return `${id}${tamanho}${valor}`;
}

/** Remove acentos e caracteres fora do conjunto aceito pelo BR Code. */
function limpar(texto, max) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .\-@]/g, '')
    .trim()
    .slice(0, max);
}

/** CRC16-CCITT-FALSE (polinômio 0x1021, valor inicial 0xFFFF), como exige o BR Code. */
export function crc16(texto) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Normaliza a chave conforme o tipo (telefone vira +55DDDNUMERO, CPF/CNPJ só dígitos). */
export function normalizarChave(tipo, chave) {
  const digitos = String(chave).replace(/\D/g, '');
  switch (tipo) {
    case 'telefone':
      if (String(chave).trim().startsWith('+')) return `+${digitos}`;
      return `+55${digitos.replace(/^55(?=\d{10,11}$)/, '')}`;
    case 'cpf':
    case 'cnpj':
      return digitos;
    case 'email':
      return String(chave).trim().toLowerCase();
    default:
      return String(chave).trim();
  }
}

/**
 * @param {{tipo:string, chave:string, nome:string, cidade:string, txid?:string}} pix
 * @returns {string} Pix copia e cola
 */
export function gerarPayloadPix({ tipo, chave, nome, cidade, txid = '***' }) {
  const contaRecebedor = campo('00', 'br.gov.bcb.pix') + campo('01', normalizarChave(tipo, chave));

  const semCrc =
    campo('00', '01') + //                      Payload Format Indicator
    campo('26', contaRecebedor) + //            Merchant Account Information (Pix)
    campo('52', '0000') + //                    Merchant Category Code
    campo('53', '986') + //                     Moeda: BRL
    campo('58', 'BR') + //                      País
    campo('59', limpar(nome, 25)) + //          Nome do recebedor
    campo('60', limpar(cidade, 15)) + //        Cidade
    campo('62', campo('05', txid)) + //         TXID ("***" = sem identificador)
    '6304'; //                                  CRC16 (o valor vem a seguir)

  return semCrc + crc16(semCrc);
}

/** Confere se um payload termina com o CRC correto. */
export function validarCrc(payload) {
  const corpo = payload.slice(0, -4);
  return corpo.endsWith('6304') && crc16(corpo) === payload.slice(-4);
}
