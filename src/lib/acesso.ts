import { createContext, useContext } from 'react';
import type { Acesso } from './dados';

/** Quem está usando o app: o regente (vê tudo) ou um membro (vê a própria ficha + Mapa e Match). */
export const AcessoCtx = createContext<Acesso>({ regente: true });
export const useAcesso = () => useContext(AcessoCtx);
/** Pode abrir a ficha completa desta pessoa? */
export const usePodeAbrir = () => {
  const a = useAcesso();
  return (id: string) => a.regente || a.meuId === id;
};
