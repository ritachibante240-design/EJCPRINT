// Funções sem dependências do React Native, para poderem ser testadas.

export type ResultadoListaPaginas = { paginas: number[]; erro?: undefined } | { paginas?: undefined; erro: string };

/**
 * Lê uma lista como "1, 5, 8-10" e devolve as páginas (sem repetições, por ordem).
 * Todas têm de estar entre `inicio` e `fim` (as páginas que vão ser impressas).
 */
export function interpretarListaPaginas(texto: string, inicio: number, fim: number): ResultadoListaPaginas {
  // Junta "8 - 10" em "8-10" antes de separar por espaços, senão o intervalo partia-se em três.
  const partes = texto
    .replace(/\s*[-–]\s*/g, '-')
    .split(/[,;\s]+/)
    .map((parte) => parte.trim())
    .filter(Boolean);
  if (partes.length === 0) return { erro: 'Indique as páginas a cores, por exemplo: 1, 5, 8-10.' };
  const paginas = new Set<number>();
  for (const parte of partes) {
    const intervalo = /^(\d+)\s*-\s*(\d+)$/.exec(parte);
    const unica = /^\d+$/.test(parte) ? Number(parte) : null;
    const de = intervalo ? Number(intervalo[1]) : unica;
    const ate = intervalo ? Number(intervalo[2]) : unica;
    if (de === null || ate === null || !Number.isSafeInteger(de) || !Number.isSafeInteger(ate) || ate < de) {
      return { erro: `"${parte}" não é uma página válida. Use, por exemplo: 1, 5, 8-10.` };
    }
    if (de < inicio || ate > fim) {
      return { erro: `A página ${de < inicio ? de : ate} está fora das páginas a imprimir (${inicio} a ${fim}).` };
    }
    for (let pagina = de; pagina <= ate; pagina += 1) paginas.add(pagina);
  }
  return { paginas: [...paginas].sort((a, b) => a - b) };
}

/** [1, 5, 8, 9, 10] → "1, 5, 8-10" */
export function formatarListaPaginas(paginas: number[]): string {
  const blocos: string[] = [];
  let i = 0;
  while (i < paginas.length) {
    let j = i;
    while (j + 1 < paginas.length && paginas[j + 1] === paginas[j] + 1) j += 1;
    blocos.push(j > i ? `${paginas[i]}-${paginas[j]}` : String(paginas[i]));
    i = j + 1;
  }
  return blocos.join(', ');
}

/** Número de WhatsApp em formato internacional (Moçambique por omissão), ou null. */
export function numeroWhatsApp(contacto: string | null | undefined): string | null {
  const digitos = (contacto ?? '').replace(/\D/g, '');
  if (/^8\d{8}$/.test(digitos)) return `258${digitos}`;
  if (/^2588\d{8}$/.test(digitos)) return digitos;
  if (/^00\d{8,15}$/.test(digitos)) return digitos.slice(2);
  if (/^\d{10,15}$/.test(digitos)) return digitos;
  return null;
}
