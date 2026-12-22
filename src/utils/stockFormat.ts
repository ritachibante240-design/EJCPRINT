export function unidadeNoSingular(unidade: string) {
  const texto = unidade.trim();
  if (/ões$/i.test(texto)) return texto.replace(/ões$/i, 'ão');
  return texto.replace(/s$/i, '');
}

export function formatarQuantidade(quantidade: number, unidade: string) {
  return `${quantidade.toLocaleString('pt-PT', { maximumFractionDigits: 3 })} ${quantidade === 1 ? unidadeNoSingular(unidade) : unidade}`;
}

export function formatarCustoUnitario(valor: number, unidade: string) {
  const casas = valor > 0 && valor < 1 ? 4 : 2;
  return `${valor.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: casas })} MT por ${unidadeNoSingular(unidade)}`;
}
