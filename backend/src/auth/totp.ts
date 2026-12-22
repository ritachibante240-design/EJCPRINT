// Implementação de TOTP (RFC 6238) sem dependências externas, para o segundo
// fator de autenticação (app autenticadora: Google Authenticator, Authy, etc.).
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const ALFABETO_BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const PERIODO_SEGUNDOS = 30;

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let valor = 0;
  let saida = '';
  for (const byte of buffer) {
    valor = (valor << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      saida += ALFABETO_BASE32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) saida += ALFABETO_BASE32[(valor << (5 - bits)) & 31];
  return saida;
}

export function base32Decode(texto: string): Buffer {
  const limpo = texto.replace(/=+$/, '').replace(/\s+/g, '').toUpperCase();
  let bits = 0;
  let valor = 0;
  const bytes: number[] = [];
  for (const caractere of limpo) {
    const indice = ALFABETO_BASE32.indexOf(caractere);
    if (indice === -1) continue;
    valor = (valor << 5) | indice;
    bits += 5;
    if (bits >= 8) {
      bytes.push((valor >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function gerarSegredoTotp(): string {
  return base32Encode(randomBytes(20));
}

function codigoParaContador(segredo: string, contador: number): string {
  const chave = base32Decode(segredo);
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64BE(BigInt(contador));
  const hmac = createHmac('sha1', chave).update(buffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binario =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return (binario % 1_000_000).toString().padStart(6, '0');
}

export function gerarCodigoTotp(segredo: string, tempoMs: number = Date.now()): string {
  return codigoParaContador(segredo, Math.floor(tempoMs / 1000 / PERIODO_SEGUNDOS));
}

// Verifica o código aceitando uma janela de ±1 período (±30s), para tolerar
// pequenas diferenças de relógio entre o telemóvel e o servidor.
export function verificarCodigoTotp(
  segredo: string,
  codigo: string,
  janela = 1,
  tempoMs: number = Date.now(),
): boolean {
  const limpo = codigo.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(limpo)) return false;
  const contadorAtual = Math.floor(tempoMs / 1000 / PERIODO_SEGUNDOS);
  for (let desvio = -janela; desvio <= janela; desvio++) {
    const esperado = codigoParaContador(segredo, contadorAtual + desvio);
    const a = Buffer.from(esperado);
    const b = Buffer.from(limpo);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return false;
}

export function construirOtpauthUri(segredo: string, conta: string, emissor = 'EJC Print'): string {
  const rotulo = encodeURIComponent(`${emissor}:${conta}`);
  const parametros = new URLSearchParams({
    secret: segredo,
    issuer: emissor,
    algorithm: 'SHA1',
    digits: '6',
    period: String(PERIODO_SEGUNDOS),
  });
  return `otpauth://totp/${rotulo}?${parametros.toString()}`;
}
