/** As 6 etapas do teste de voz (ordem e instruções). */
export type Gravada = 'leitura' | 'musica' | 'subir' | 'descer' | 'folego';
export type EtapaId = Gravada | 'escala';
export type Passo = 'dados' | EtapaId | 'resultado';
export const ETAPAS: { id: EtapaId; titulo: string; instrucao: string; max: number }[] = [
  { id: 'leitura', titulo: '1. Leitura', instrucao: 'Leia o texto abaixo em voz alta, na sua voz normal de conversa.', max: 40 },
  { id: 'musica', titulo: '2. Cantar um trecho', instrucao: 'Cante um trecho de um louvor que você conhece bem (o refrão já basta), no tom que for mais confortável. Uns 15 a 20 segundos.', max: 40 },
  { id: 'subir', titulo: '3. Sirene subindo', instrucao: 'Faça "uuu" começando numa nota confortável e vá subindo devagar, como uma sirene, até o mais agudo que conseguir SEM forçar. Pode fazer 2 vezes.', max: 25 },
  { id: 'descer', titulo: '4. Sirene descendo', instrucao: 'Agora o contrário: "uuu" começando confortável e descendo devagar até o mais grave que conseguir, sem forçar. Pode fazer 2 vezes.', max: 25 },
  { id: 'escala', titulo: '5. Escala guiada', instrucao: 'O app toca uma nota e a pessoa repete em "LÁ", firme, sem deslizar (se travar no agudo, pode trocar para "LU"). A cada acerto a nota sobe um tom; depois desce. Se a voz começar a forçar (careta, voz apertada), aperte "Está forçando".', max: 0 },
  { id: 'folego', titulo: '6. Fôlego', instrucao: 'Respire fundo e cante "aaa" numa nota confortável, reta, o MAIS TEMPO que conseguir, sem mudar a nota. Pare quando o ar acabar.', max: 45 },
];
