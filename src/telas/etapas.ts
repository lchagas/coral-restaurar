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
  { id: 'musica', titulo: '2. Cantar um trecho', instrucao: 'Cante um trecho de um louvor que você conhece bem (o refrão já basta), no tom que for mais confortável. Uns 15 a 20 segundos.', max: 40 },
  { id: 'subir', titulo: '3. Subindo a escada', instrucao: 'O celular toca uma nota e você repete com "uuu". A cada vez ele sobe um pouquinho. Vá acompanhando até onde a voz for, sem gritar.', max: 0 },
  { id: 'descer', titulo: '4. Descendo a escada', instrucao: 'Agora o contrário: o celular vai descendo e você acompanha com "uuu", até onde a voz for sem roncar.', max: 0 },
  { id: 'folego', titulo: '5. Fôlego', instrucao: 'Respire fundo e cante "aaa" numa nota confortável, reta, o MAIS TEMPO que conseguir, sem mudar a nota. Pare quando o ar acabar.', max: 45 },
];
