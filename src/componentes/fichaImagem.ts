import { NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO } from '../features/voz/classificar';
import { ANTES_DE_CANTAR } from '../features/voz/cuidados';
import { exercicioPorId } from '../features/voz/exercicios';
import { matchesDe } from '../features/voz/matching';
import { CONHECA, explicarVoz, fortesETreinar, fraseLugar, INSTRUMENTO, ondeCanta, selosSimples } from '../features/voz/simples';

const COR: Record<string, [string, string]> = {
  soprano: ['#e0457b', '#f59bb8'],
  mezzo: ['#a9241d', '#ef6b5e'],
  contralto: ['#6a3fb5', '#a77ce8'],
  tenor: ['#d0611f', '#f4a261'],
  baritono: ['#0f6fb8', '#4fb0ef'],
  baixo: ['#1f7a2b', '#5cc06a'],
};
const F = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
const W = 1080;
const M = 70; // margem
const L = W - 2 * M; // largura útil

function quebrar(c: CanvasRenderingContext2D, texto: string, max: number): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (const p of texto.split(' ')) {
    const t = atual ? `${atual} ${p}` : p;
    if (c.measureText(t).width > max && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = t;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function caixa(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}

/**
 * Ficha completa da pessoa numa imagem comprida (1080 de largura), em linguagem simples,
 * para mandar pelo WhatsApp. Desenha duas vezes: a 1ª só para medir a altura.
 */
export async function gerarFichaImagem(m: Membro, todos: Membro[]): Promise<Blob | null> {
  const r = m.resultado;
  if (!r) return null;
  const logo = new Image();
  logo.src = '/logo.webp';
  await logo.decode().catch(() => undefined);

  const desenhar = (c: CanvasRenderingContext2D, H: number): number => {
    const [cor1, cor2] = COR[r.tipo]!;
    const k = CONHECA[r.tipo];
    const ins = INSTRUMENTO[r.tipo];
    const fem = m.genero === 'feminino';
    const nomeTipo = NOME_TIPO[r.tipo];
    c.textBaseline = 'alphabetic';

    // fundo
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, 560);
    g.addColorStop(0, cor1);
    g.addColorStop(1, cor2);
    c.fillStyle = g;
    c.fillRect(0, 0, W, 560);

    // cabeçalho
    if (logo.complete && logo.naturalWidth) {
      c.fillStyle = '#fff';
      caixa(c, M, 50, 130, 130, 30);
      c.fill();
      c.drawImage(logo, M + 10, 60, 110, 110 * (logo.naturalHeight / logo.naturalWidth));
    }
    c.fillStyle = '#fff';
    c.textAlign = 'left';
    c.font = `bold 44px ${F}`;
    c.fillText('Coral Restaurar', M + 160, 105);
    c.font = `34px ${F}`;
    c.fillText('Ficha da voz', M + 160, 155);
    c.textAlign = 'center';
    c.font = `bold 64px ${F}`;
    c.fillText(m.nome, W / 2, 270, L);
    c.font = `40px ${F}`;
    c.fillText(`${ins.icone}  Sua voz é`, W / 2, 340);
    c.font = `bold 110px ${F}`;
    c.fillText(nomeTipo.toUpperCase(), W / 2, 460, L);
    const onde = ondeCanta(m);
    c.font = `32px ${F}`;
    c.fillText(onde ? `📍 ${onde.curto}` : `Grupo dos ${NOME_NAIPE[r.tipo]}`, W / 2, 520, L);

    let y = 620;
    const titulo = (t: string) => {
      y += 90;
      c.textAlign = 'left';
      c.fillStyle = cor1;
      c.font = `bold 42px ${F}`;
      c.fillText(t, M, y);
      y += 24;
    };
    const paragrafo = (t: string, opts: { cor?: string; fonte?: number; negrito?: boolean; recuo?: number } = {}) => {
      const fs = opts.fonte ?? 32;
      c.textAlign = 'left';
      c.fillStyle = opts.cor ?? '#2b3a52';
      c.font = `${opts.negrito ? 'bold ' : ''}${fs}px ${F}`;
      for (const l of quebrar(c, t, L - (opts.recuo ?? 0))) {
        y += fs * 1.35;
        c.fillText(l, M + (opts.recuo ?? 0), y);
      }
    };
    const caixaTexto = (fundo: string, conteudo: () => void) => {
      const y0 = y;
      conteudo();
      const h = y - y0 + 34;
      // pinta o fundo por cima com "multiply": o branco vira a cor clara e o texto continua escuro
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = fundo;
      caixa(c, M - 24, y0 + 4, L + 48, h, 26);
      c.fill();
      c.restore();
      y += 50;
    };

    // Conheça sua voz
    titulo('🎶 Conheça sua voz');
    paragrafo(`${nomeTipo} ${k.definicao}`, { negrito: true, fonte: 36, cor: '#10223f' });
    y += 10;
    paragrafo(`${ins.icone} Sua voz lembra ${ins.nome}: ${ins.frase}.`, { fonte: 32 });
    if (onde) {
      y += 10;
      paragrafo(onde.texto, { fonte: 30 });
    }
    y += 16;
    paragrafo(`${fem ? 'Uma mulher' : 'Um homem'} ${nomeTipo.toLowerCase()} geralmente tem:`, { negrito: true, cor: '#10223f' });
    for (const [t, d] of k.caracteristicas) {
      y += 6;
      paragrafo(`●  ${t}`, { negrito: true, cor: cor1 });
      paragrafo(d.charAt(0).toUpperCase() + d.slice(1), { recuo: 42, fonte: 30 });
    }
    y += 20;
    caixaTexto('#fff6dc', () => {
      paragrafo(`✨ Curiosidade: ${k.curiosidade}`, { cor: '#6b4e00', fonte: 30 });
    });
    paragrafo(`🌟 Vozes famosas do mesmo tipo: ${k.famosos}`, { negrito: true, fonte: 30, cor: '#10223f' });
    y += 24;
    caixaTexto('#e8f1fb', () => {
      paragrafo('🤯 Você sabia?', { negrito: true, cor: '#0b3b82' });
      paragrafo(k.voceSabia, { fonte: 30 });
    });
    paragrafo('📅 No seu dia a dia', { negrito: true, cor: '#10223f' });
    for (const d of k.diaADia) paragrafo(`•  ${d}`, { fonte: 30, recuo: 10 });

    // Sua voz, explicada
    titulo('🔎 Sua voz, explicada');
    for (const e of explicarVoz(m)) {
      y += 8;
      paragrafo(`${e.icone} ${e.titulo}: ${e.valor}`, { negrito: true, cor: '#10223f' });
      paragrafo(e.texto, { fonte: 29 });
    }
    const selos = selosSimples(m);
    if (selos.length) {
      y += 24;
      paragrafo(selos.join('   ·   '), { negrito: true, fonte: 28, cor: cor1 });
    }

    // Pontos fortes e para crescer
    const { fortes, treinar } = fortesETreinar(m);
    titulo('💪 Seus pontos fortes');
    if (fortes.length) for (const f of fortes) paragrafo(`✅ ${f}`, { fonte: 31 });
    else paragrafo('Todo começo é assim! Com os exercícios eles aparecem rapidinho.', { fonte: 30 });
    titulo('🌱 Para crescer');
    for (const t of treinar) {
      paragrafo(`➜ ${t.texto}`, { negrito: true, fonte: 31, cor: '#10223f' });
      const ex = exercicioPorId(t.exercicio);
      if (ex) {
        paragrafo(`Exercício: ${ex.nome}`, { fonte: 29, cor: '#1d6b47', negrito: true, recuo: 42 });
        ex.passos
          .map((p) => p.replace(/^Toque no botão e /, 'Com o app do coral (ou alguém tocando a nota), ').replace(/^Toque no botão\.?\s*/, ''))
          .filter(Boolean)
          .forEach((p, i) => paragrafo(`${i + 1}. ${p}`, { fonte: 28, recuo: 42 }));
      }
      y += 10;
    }

    // Afinação
    if (m.avaliacao) {
      titulo(`🎯 Afinação: ${m.avaliacao.notaAfinacao} de 100`);
      const d = m.avaliacao.dicas[0];
      if (d) paragrafo(d.titulo, { fonte: 30 });
    }

    // Seu lugar no coral
    const lugar = fraseLugar(m, todos);
    if (lugar) {
      titulo('🗺️ Seu lugar no coral');
      caixaTexto('#e6f2ec', () => {
        paragrafo(`${lugar.gemea ? '❤️' : '📍'} ${lugar.titulo}`, { negrito: true, fonte: 36, cor: lugar.gemea ? '#d62839' : '#0b3b82' });
        paragrafo(lugar.lado, { fonte: 31 });
        if (lugar.outro) paragrafo(lugar.outro, { fonte: 31 });
        if (lugar.texto) paragrafo(lugar.texto, { fonte: 31 });
      });
    }

    // Quem canta perto
    const pares = matchesDe(m, todos).filter((x) => x.pontos >= 65).slice(0, 3);
    if (pares.length) {
      titulo('🤝 Quem canta perto de você');
      for (const p of pares) paragrafo(`${p.pontos >= 70 ? '💎 Match Raro' : p.pontos >= 60 ? '⭐ Super Match' : p.pontos >= 50 ? '👍 Match' : '🎵 Parecidas'}: ${p.b.nome}`, { fonte: 31 });
    }

    // Cuidados
    titulo('🍎 Cuidando da voz');
    for (const cu of ANTES_DE_CANTAR.slice(0, 4)) paragrafo(`${cu.icone} ${cu.titulo}`, { fonte: 31 });

    // fecho
    y += 60;
    c.textAlign = 'center';
    c.fillStyle = cor1;
    c.font = `bold 42px ${F}`;
    c.fillText(`${k.fecho} ❤️`, W / 2, y, L);
    y += 60;
    c.fillStyle = '#5d6b80';
    c.font = `italic 32px ${F}`;
    c.fillText('"Cantarei ao Senhor enquanto eu viver." Salmos 104:33', W / 2, y, L);
    y += 60;
    return y;
  };

  // 1ª passada: mede
  const rasc = document.createElement('canvas');
  rasc.width = W;
  rasc.height = 10;
  const rc = rasc.getContext('2d');
  if (!rc) return null;
  const H = Math.min(12000, Math.ceil(desenhar(rc, 10)));
  // 2ª passada: desenha de verdade
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  if (!c) return null;
  desenhar(c, H);
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/jpeg', 0.82));
}
