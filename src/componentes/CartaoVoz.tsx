import { useEffect, useState } from 'react';
import { gerarFichaImagem } from './fichaImagem';
import { naipeDe, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO, type TipoVoz as Naipe } from '../features/voz/classificar';
import { matchesDe } from '../features/voz/matching';
import { CONHECA, INSTRUMENTO, ondeCanta, selosSimples } from '../features/voz/simples';
import { nomeDoCoralAberto } from '../lib/dados';

const VISUAL: Record<Naipe, { icone: string; cor1: string; cor2: string }> = {
  soprano: { icone: '🎻', cor1: '#e0457b', cor2: '#f59bb8' },
  mezzo: { icone: '🎹', cor1: '#a9241d', cor2: '#ef6b5e' },
  contralto: { icone: '🎷', cor1: '#6a3fb5', cor2: '#a77ce8' },
  tenor: { icone: '🎺', cor1: '#d0611f', cor2: '#f4a261' },
  baritono: { icone: '🎸', cor1: '#0f6fb8', cor2: '#4fb0ef' },
  baixo: { icone: '🥁', cor1: '#1f7a2b', cor2: '#5cc06a' },
};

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
  else c.rect(x, y, w, h); // celulares antigos
}

/** Desenha o cartão da voz em formato de status do WhatsApp (1080x1920, 9:16) e devolve como PNG. */
async function gerarImagem(m: Membro, n: Naipe, todos: Membro[]): Promise<Blob | null> {
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  if (!c) return null;
  const v = VISUAL[n];
  const r = m.resultado!;
  const k = CONHECA[r.tipo];
  const nomeTipo = NOME_TIPO[r.tipo];
  const fem = m.genero === 'feminino';
  const primeiro = m.nome.split(' ')[0]!;
  const F = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

  // fundo com degradê e brilhos
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, v.cor1);
  g.addColorStop(1, v.cor2);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (const [x, y, rr] of [[120, 140, 220], [980, 420, 260], [80, 1700, 240], [1000, 1850, 200]] as const) {
    const b = c.createRadialGradient(x, y, 0, x, y, rr);
    b.addColorStop(0, 'rgba(255,255,255,0.22)');
    b.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = b;
    c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.font = `90px ${F}`;
  c.fillText('♪', 70, 110);
  c.fillText('♫', W - 150, 200);
  c.fillText('♬', 60, H - 260);
  c.fillText('♩', W - 120, H - 330);

  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.font = `bold 78px ${F}`;
  c.fillText(`🎉 Parabéns, ${primeiro}!`, W / 2, 135);
  c.font = `40px ${F}`;
  c.fillText(`Você descobriu a sua voz no ${nomeDoCoralAberto()}`, W / 2, 195);

  const px = 56, py = 240, pw = W - 112;
  const esq = px + 70, larg = pw - 140;

  const conteudo = (c: CanvasRenderingContext2D): number => {
    c.textAlign = 'center';
    c.font = `90px ${F}`;
    c.fillText(v.icone, W / 2, py + 100);
    c.fillStyle = '#5d6b80';
    c.font = `38px ${F}`;
    c.fillText('Sua voz é', W / 2, py + 172);
    c.fillStyle = v.cor1;
    c.font = `bold 120px ${F}`;
    c.fillText(nomeTipo.toUpperCase(), W / 2, py + 280, pw - 60);
    let y = py + 336;
    c.fillStyle = '#10223f';
    c.font = `bold 40px ${F}`;
    for (const l of quebrar(c, `${nomeTipo} ${k.definicao}`, larg)) {
      c.fillText(l, W / 2, y);
      y += 50;
    }
    const onde = ondeCanta(m);
    if (onde) {
      y += 14;
      c.font = `bold 36px ${F}`;
      const t = `📍 ${onde.curto}`;
      const w = Math.min(larg + 40, c.measureText(t).width + 60);
      c.fillStyle = v.cor1;
      caixa(c, W / 2 - w / 2, y - 44, w, 64, 32);
      c.fill();
      c.fillStyle = '#fff';
      c.fillText(t, W / 2, y, larg + 10);
      y += 50;
      c.fillStyle = '#10223f';
    }

    // instrumento que lembra a voz
    const ins = INSTRUMENTO[r.tipo];
    y += 26;
    c.fillStyle = '#3b4a60';
    c.font = `italic 34px ${F}`;
    for (const l of quebrar(c, `Sua voz lembra ${ins.nome} ${ins.icone}: ${ins.frase}.`, larg)) {
      c.fillText(l, W / 2, y);
      y += 44;
    }
    c.fillStyle = '#10223f';
    c.font = `bold 30px ${F}`;
    for (const l of quebrar(c, `🌟 Mesmo tipo de voz de ${k.famosos}`, larg)) {
      c.fillText(l, W / 2, y + 6);
      y += 42;
    }

    // escada das vozes (do grave ao agudo), com a da pessoa em destaque
    y += 20;
    const escada = (fem ? ['contralto', 'mezzo', 'soprano'] : ['baixo', 'baritono', 'tenor']) as Naipe[];
    const gap = 18, bw = (larg + 40 - gap * 2) / 3, bh = 130, bx0 = esq - 20;
    escada.forEach((t, i) => {
      const x = bx0 + i * (bw + gap);
      const eu = t === r.tipo;
      c.fillStyle = eu ? VISUAL[t].cor1 : '#f0f3f8';
      caixa(c, x, y, bw, bh, 26);
      c.fill();
      if (eu) {
        c.strokeStyle = '#f2b50f';
        c.lineWidth = 6;
        caixa(c, x, y, bw, bh, 26);
        c.stroke();
      }
      c.textAlign = 'center';
      c.font = `52px ${F}`;
      c.globalAlpha = eu ? 1 : 0.55;
      c.fillText(INSTRUMENTO[t].icone, x + bw / 2, y + 62);
      c.globalAlpha = 1;
      c.fillStyle = eu ? '#fff' : '#7b879a';
      c.font = `bold ${eu ? 32 : 28}px ${F}`;
      c.fillText(NOME_TIPO[t].replace('Mezzo-soprano', 'Mezzo'), x + bw / 2, y + 108, bw - 16);
      if (eu) {
        c.fillStyle = VISUAL[t].cor1;
        c.font = `bold 30px ${F}`;
        c.fillText('▲ VOCÊ', x + bw / 2, y + bh + 40);
      }
    });
    y += bh + 40;
    c.fillStyle = '#7b879a';
    c.font = `bold 26px ${F}`;
    c.textAlign = 'left';
    c.fillText('◀ mais grave', bx0, y);
    c.textAlign = 'right';
    c.fillText('mais aguda ▶', bx0 + larg + 40, y);
    c.textAlign = 'center';

    // selos (só coisas boas), em frases simples, quebrando em linhas
    y += 100;
    c.textAlign = 'center';
    const selos = selosSimples(m);
    const pares = matchesDe(m, todos).filter((x) => x.pontos >= 65).slice(0, 2);
    if (pares.length) selos.push(`🤝 Combina com ${pares.map((x) => x.b.nome.split(' ')[0]).join(' e ')}`);
    c.font = `bold 30px ${F}`;
    const linhasSelos: string[][] = [[]];
    let lw = 0;
    for (const t of selos.slice(0, 4)) {
      const w = c.measureText(t).width + 44;
      if (lw + w > larg + 40 && linhasSelos[linhasSelos.length - 1]!.length) {
        linhasSelos.push([]);
        lw = 0;
      }
      linhasSelos[linhasSelos.length - 1]!.push(t);
      lw += w + 14;
    }
    for (const linha of linhasSelos.filter((l) => l.length)) {
      const ws = linha.map((t) => Math.min(larg + 40, c.measureText(t).width + 44));
      let sx = W / 2 - (ws.reduce((a2, b2) => a2 + b2, 0) + 14 * (linha.length - 1)) / 2;
      linha.forEach((t, i) => {
        c.fillStyle = '#eef3fa';
        caixa(c, sx, y - 42, ws[i]!, 62, 31);
        c.fill();
        c.fillStyle = '#10223f';
        c.fillText(t, sx + ws[i]! / 2, y, ws[i]! - 20);
        sx += ws[i]! + 14;
      });
      y += 76;
    }
    y -= 26;

    // curiosidade
    c.font = `31px ${F}`;
    const linhasCur = quebrar(c, `✨ Curiosidade: ${k.curiosidade}`, larg - 40).slice(0, 4);
    const hBox = 50 + linhasCur.length * 42;
    c.fillStyle = '#fff6dc';
    caixa(c, esq - 20, y, larg + 40, hBox, 28);
    c.fill();
    c.fillStyle = '#6b4e00';
    let cy = y + 52;
    for (const l of linhasCur) {
      c.fillText(l, W / 2, cy);
      cy += 42;
    }
    y += hBox + 62;
    c.fillStyle = v.cor1;
    c.font = `bold 40px ${F}`;
    c.fillText(`${k.fecho} ❤️`, W / 2, y);
      return y;

  };
  // 1ª passada num rascunho só para medir a altura do painel
  const rasc = document.createElement('canvas').getContext('2d');
  const fim = rasc ? conteudo(rasc) : py + 1400;
  const ph = Math.min(H - py - 200, fim - py + 54);
  // painel branco
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.18)';
  c.shadowBlur = 40;
  c.shadowOffsetY = 12;
  c.fillStyle = '#fff';
  caixa(c, px, py, pw, ph, 52);
  c.fill();
  c.restore();
  conteudo(c);

  // logo pequeno no canto do painel
  const logo = new Image();
  logo.src = '/simbolo.webp';
  await logo.decode().catch(() => undefined);
  if (logo.complete && logo.naturalWidth) c.drawImage(logo, px + 26, py + 26, 120, 120 * (logo.naturalHeight / logo.naturalWidth));

  // rodapé
  c.fillStyle = '#fff';
  c.font = `bold 46px ${F}`;
  const fy = Math.max(py + ph + 85, H - 190);
  c.textAlign = 'center';
  c.fillText(`${fem ? 'Bem-vinda' : 'Bem-vindo'} ao grupo ${fem ? 'das' : 'dos'} ${NOME_NAIPE[n]}! 💖`, W / 2, Math.min(fy, H - 150), W - 80);
  c.font = `italic 34px ${F}`;
  c.fillText('"Cantarei ao Senhor enquanto eu viver."', W / 2, H - 85);
  c.font = `30px ${F}`;
  c.fillText('Salmos 104:33', W / 2, H - 42);
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/jpeg', 0.9));
}

type Tipo = 'cartao' | 'ficha';

/** Cartão bonito da voz, com botão para mandar no WhatsApp como imagem. */
export function CartaoVoz({ membro, todos = [] }: { membro: Membro; todos?: Membro[] }) {
  const [msg, setMsg] = useState('');
  const [gerando, setGerando] = useState<'' | Tipo>('');
  // imagens já prontas: o celular só deixa abrir o "Compartilhar" logo depois do toque,
  // então a imagem precisa estar pronta antes (senão o botão "não faz nada")
  const [prontos, setProntos] = useState<Partial<Record<Tipo, File>>>({});
  const n = naipeDe(membro);
  const chave = `${membro.id}|${membro.resultado?.tipo}|${todos.length}`;

  const gerar = async (t: Tipo): Promise<File | null> => {
    const blob = t === 'cartao' ? await gerarImagem(membro, n!, todos) : await gerarFichaImagem(membro, todos);
    if (!blob) return null;
    const ext = blob.type === 'image/png' ? 'png' : 'jpg';
    return new File([blob], `${t === 'cartao' ? 'voz' : 'ficha'}-${membro.nome}.${ext}`, { type: blob.type });
  };

  // prepara o cartão em segundo plano, assim o primeiro toque já envia
  useEffect(() => {
    setProntos({});
    if (!n || !membro.resultado) return;
    let vivo = true;
    const id = window.setTimeout(() => {
      void gerar('cartao').then((f) => vivo && f && setProntos((p) => ({ ...p, cartao: f })));
    }, 600);
    return () => {
      vivo = false;
      window.clearTimeout(id);
    };
  }, [chave]);

  if (!n || !membro.resultado) return null;
  const v = VISUAL[n];
  const primeiro = membro.nome.split(' ')[0];
  const TEXTO: Record<Tipo, string> = {
    cartao: `🎉 ${primeiro}, você descobriu a sua voz: ${NOME_TIPO[membro.resultado.tipo]}! Que alegria ter você no ${nomeDoCoralAberto()}. 🎶`,
    ficha: `📄 ${primeiro}, aqui está a ficha completa da sua voz no ${nomeDoCoralAberto()}. 🎶`,
  };

  function baixar(arq: File) {
    const url = URL.createObjectURL(arq);
    const a = document.createElement('a');
    a.href = url;
    a.download = arq.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setMsg('Imagem salva no celular. É só enviar pelo WhatsApp.');
  }

  async function enviar(t: Tipo) {
    setMsg('');
    const arq = prontos[t];
    if (!arq) {
      // ainda não está pronta: prepara e pede um toque para enviar
      setGerando(t);
      const f = await gerar(t);
      setGerando('');
      if (!f) return setMsg('Não consegui montar a imagem. Tente de novo.');
      setProntos((p) => ({ ...p, [t]: f }));
      setMsg('✅ Imagem pronta! Toque de novo para enviar.');
      return;
    }
    if (navigator.canShare?.({ files: [arq] })) {
      try {
        await navigator.share({ files: [arq], text: TEXTO[t] });
      } catch (e) {
        if ((e as Error).name !== 'AbortError') baixar(arq); // sem permissão para compartilhar: salva a imagem
      }
      return;
    }
    baixar(arq);
  }

  const rotulo = (t: Tipo, normal: string) => (gerando === t ? '⏳ Preparando…' : prontos[t] ? (t === 'ficha' ? '✅ Pronto! Toque para enviar' : `📤 ${normal}`) : t === 'ficha' ? `📄 ${normal}` : `📤 ${normal}`);

  return (
    <div className="cartao-voz" style={{ background: `linear-gradient(135deg, ${v.cor1}, ${v.cor2})` }}>
      <span className="cv-icone">{v.icone}</span>
      <div>
        <small>{membro.nome}</small>
        <strong>{NOME_TIPO[membro.resultado.tipo]}</strong>
        {ondeCanta(membro) && <small>🎵 a 4 vozes: com {membro.genero === 'feminino' ? 'as' : 'os'} {NOME_NAIPE[membro.resultado.naipe].toLowerCase()}</small>}
      </div>
      <div className="cv-botoes">
        <button className="cv-botao" disabled={!!gerando} onClick={() => void enviar('cartao')}>
          {rotulo('cartao', 'Enviar cartão')}
        </button>
        <button className={`cv-botao ${prontos.ficha ? 'pronto' : ''}`} disabled={!!gerando} onClick={() => void enviar('ficha')}>
          {rotulo('ficha', 'Enviar ficha completa')}
        </button>
      </div>
      {msg && <p className="cv-msg">{msg}</p>}
    </div>
  );
}
