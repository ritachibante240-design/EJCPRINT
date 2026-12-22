/**
 * Endereço do backend, sem a barra final, ou null se não estiver configurado.
 * Um só sítio para ler EXPO_PUBLIC_API_URL (antes estava copiado em vários serviços).
 */
export function obterUrlApi(): string | null {
  const url = process.env.EXPO_PUBLIC_API_URL?.trim();
  return url ? url.replace(/\/$/, '') : null;
}
