/**
 * As 5 etapas do teste de voz (ordem e instruções).
 * A "escala guiada" antiga (id 'escala') saiu: a subida e a descida guiadas já medem a extensão,
 * e os dados antigos dela continuam valendo.
 */
export type Gravada = 'leitura' | 'musica' | 'subir' | 'descer' | 'folego';
export type EtapaId = Gravada | 'escala';
export type Passo = 'dados' | EtapaId | 'resultado';
export const ETAPAS: { id: EtapaId; titulo: string; instrucao: string; max: number }[] = [
  { id: 'leitura', titulo: '1. Leitura', instrucao: 'Leia o texto abaixo em voz alta, na sua voz normal de conversa.', max: 40 },
  { id: 'musica', titulo: '2. Cantar um trecho', instrucao: 'Cante o refrão de um louvor que você sabe de cor, do jeito que você canta na igreja. Uns 15 segundos, sem parar.', max: 40 },
  { id: 'subir', titulo: '3. Imite o celular: notas finas', instrucao: 'O celular canta uma nota. Você imita com "uuu", igualzinho, como um eco. A cada vez a nota fica um pouco mais fina. Vá imitando até onde der, sem gritar.', max: 0 },
  { id: 'descer', titulo: '4. Imite o celular: notas grossas', instrucao: 'Igual à anterior, mas agora cada nota fica um pouco mais grossa. Imite com "uuu" até onde der.', max: 0 },
  { id: 'folego', titulo: '5. Fôlego', instrucao: 'Respire fundo e cante "aaa" numa nota só, a que sair mais fácil, pelo MAIOR tempo que conseguir. Pare quando o ar acabar.', max: 45 },
];
