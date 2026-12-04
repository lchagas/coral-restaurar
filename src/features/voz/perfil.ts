import type { Genero, Medidas } from './classificar';
import { midiParaHz, nomeNota } from './pitch';

export interface Info {
  rotulo: string;
  valor: string;
  explicacao: string;
  nivel?: 'bom' | 'medio' | 'atencao';
}

const nota = (m: number) => nomeNota(m);
const fmt = (n: number, c = 0) => n.toFixed(c).replace('.', ',');

/** Todas as informações da voz, em linguagem simples para o regente. */
export function perfilDaVoz(md: Medidas, genero: Genero): Info[] {
  const out: Info[] = [];
  // testes feitos na primeira versão do app não tinham tessitura/Hz: calcula na hora
  const tess = md.tessitura ?? { baixa: md.centro - 2, alta: md.centro + 2 };
  const falaHz = md.falaHz ?? midiParaHz(md.fala);
  out.push({
    rotulo: 'Região confortável (tessitura)',
    valor: `${nota(tess.baixa)} a ${nota(tess.alta)}`,
    explicacao: 'Onde a voz passa a maior parte do tempo cantando sem esforço. É a informação mais importante para escolher o naipe.',
  });
  if (md.util) {
    out.push({
      rotulo: 'Extensão útil (afinada)',
      valor: `${nota(md.util.grave)} a ${nota(md.util.agudo)} · ${Math.round(md.util.extensao)} semitons`,
      explicacao: 'Notas da escala guiada que a pessoa repetiu afinada. É o que ela consegue usar de verdade numa música.',
      nivel: md.util.extensao >= 15 ? 'bom' : md.util.extensao >= 10 ? 'medio' : 'atencao',
    });
  }
  out.push({
    rotulo: 'Extensão total (sirene)',
    valor: `${nota(md.grave)} a ${nota(md.agudo)} · ${Math.round(md.extensao)} semitons`,
    explicacao: 'Do mais grave ao mais agudo que a voz alcançou, mesmo sem afinação. Mostra até onde a voz vai.',
    nivel: md.extensao >= 19 ? 'bom' : md.extensao >= 12 ? 'medio' : 'atencao',
  });
  if (!Number.isNaN(md.fala)) {
    const ref = genero === 'feminino' ? [165, 255] : [85, 155];
    out.push({
      rotulo: 'Voz falada',
      valor: `${nota(md.fala)} · ${Math.round(falaHz)} Hz`,
      explicacao: `Altura média da fala. O normal para voz ${genero === 'feminino' ? 'feminina' : 'masculina'} adulta fica entre ${ref[0]} e ${ref[1]} Hz. Fala mais grave costuma indicar naipe mais grave.`,
    });
  }
  if (md.passagem !== undefined) {
    out.push({
      rotulo: 'Quebra de registro (passagem)',
      valor: nota(md.passagem),
      explicacao:
        genero === 'masculino'
          ? 'Nota onde a voz "virou" para o falsete na sirene. Em tenores costuma ser perto de Sol3 (G4), em barítonos perto de Mi3 (E4) e em baixos perto de Dó3 (C4).'
          : 'Nota onde a voz mudou de "peito" para "cabeça" na sirene. Ajuda a saber onde a pessoa precisa de cuidado para a voz não falhar.',
    });
  }
  const f = md.folego;
  if (f) {
    const [bom, ok] = genero === 'feminino' ? [15, 10] : [20, 12];
    out.push({
      rotulo: 'Fôlego (nota sustentada)',
      valor: `${fmt(f.segundos, 1)} segundos`,
      explicacao: `Tempo segurando uma nota num fôlego só. Bom: acima de ${bom}s. Abaixo de ${ok}s vale treinar respiração.`,
      nivel: f.segundos >= bom ? 'bom' : f.segundos >= ok ? 'medio' : 'atencao',
    });
    out.push({
      rotulo: 'Estabilidade da nota',
      valor: `±${Math.round(f.estabilidade)} cents`,
      explicacao: 'Quanto a nota "treme" enquanto é sustentada (100 cents = meio tom). Até 15 é muito firme; acima de 30 a nota está balançando.',
      nivel: f.estabilidade <= 15 ? 'bom' : f.estabilidade <= 30 ? 'medio' : 'atencao',
    });
    out.push({
      rotulo: 'Vibrato',
      valor: f.vibratoHz ? `${fmt(f.vibratoHz, 1)} por segundo · ±${Math.round(f.vibratoCents!)} cents` : 'Sem vibrato (voz reta)',
      explicacao: f.vibratoHz
        ? 'Ondulação natural da voz. Entre 5 e 7 por segundo é o vibrato "bonito". No coro, um vibrato muito largo atrapalha a mistura do naipe.'
        : 'Voz reta, sem ondulação. Ótimo para coro: mistura fácil com o naipe.',
      nivel: !f.vibratoCents || f.vibratoCents < 60 ? 'bom' : 'medio',
    });
  }
  return out;
}
