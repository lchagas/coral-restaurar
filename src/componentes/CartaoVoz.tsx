import { useState } from 'react';
import { naipeDe, NAIPE_SINGULAR, NOME_NAIPE, type Membro } from '../features/voz/agrupar';
import type { Naipe } from '../features/voz/classificar';
import { matchesDe } from '../features/voz/matching';
import { COR_DA_VOZ, posicaoDaVoz, SOBRE_O_TIPO } from '../features/voz/simples';

const VISUAL: Record<Naipe, { icone: string; cor1: string; cor2: string }> = {
  soprano: { icone: '🕊️', cor1: '#e0457b', cor2: '#f59bb8' },
  contralto: { icone: '🌿', cor1: '#6a3fb5', cor2: '#a77ce8' },
  tenor: { icone: '☀️', cor1: '#0f6fb8', cor2: '#4fb0ef' },
  baixo: { icone: '⛰️', cor1: '#1f7a2b', cor2: '#5cc06a' },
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

/** Desenha o cartão da voz num canvas (1080x1350, formato de post) e devolve como imagem PNG. */
async function gerarImagem(m: Membro, n: Naipe, todos: Membro[]): Promise<Blob | null> {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  if (!c) return null;
  const v = VISUAL[n];
  const r = m.resultado!;
  const sobre = SOBRE_O_TIPO[r.tipo];
  const fem = m.genero === 'feminino';
  const primeiro = m.nome.split(' ')[0]!;

  // fundo
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, v.cor1);
  g.addColorStop(1, v.cor2);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // notinhas de enfeite
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.font = '90px system-ui, sans-serif';
  c.fillText('♪', 60, 120);
  c.fillText('♫', W - 140, 170);
  c.fillText('♩', W - 110, H - 230);
  c.fillText('♬', 50, H - 200);

  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.font = 'bold 72px system-ui, sans-serif';
  c.fillText(`🎉 Parabéns, ${primeiro}!`, W / 2, 125);
  c.font = '40px system-ui, sans-serif';
  c.fillText('Você descobriu a sua voz no Coral Restaurar', W / 2, 190);

  // painel branco
  const px = 60, py = 240, pw = W - 120, ph = 920;
  c.fillStyle = 'rgba(255,255,255,0.97)';
  caixa(c, px, py, pw, ph, 48);
  c.fill();

  c.font = '110px system-ui, sans-serif';
  c.fillText(v.icone, W / 2, py + 135);
  c.fillStyle = '#5d6b80';
  c.font = '38px system-ui, sans-serif';
  c.fillText('Sua voz é', W / 2, py + 200);
  c.fillStyle = v.cor1;
  c.font = 'bold 112px system-ui, sans-serif';
  c.fillText(NAIPE_SINGULAR[n].toUpperCase(), W / 2, py + 310);
  c.fillStyle = '#10223f';
  c.font = 'bold 40px system-ui, sans-serif';
  c.fillText(sobre.curto, W / 2, py + 370);
  c.fillStyle = '#3b4a60';
  c.font = '34px system-ui, sans-serif';
  let y = py + 420;
  for (const l of quebrar(c, sobre.texto, pw - 120)) {
    c.fillText(l, W / 2, y);
    y += 44;
  }

  // régua grave -> agudo
  y += 30;
  const bx = px + 90, bw = pw - 180;
  const gr = c.createLinearGradient(bx, 0, bx + bw, 0);
  gr.addColorStop(0, '#1f7a2b');
  gr.addColorStop(0.5, '#f2b50f');
  gr.addColorStop(1, '#e0457b');
  c.fillStyle = gr;
  caixa(c, bx, y, bw, 22, 11);
  c.fill();
  const mx = bx + bw * posicaoDaVoz(m);
  c.fillStyle = '#fff';
  c.strokeStyle = v.cor1;
  c.lineWidth = 8;
  c.beginPath();
  c.arc(mx, y + 11, 24, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#5d6b80';
  c.font = 'bold 28px system-ui, sans-serif';
  c.textAlign = 'left';
  c.fillText('GRAVE', bx, y + 70);
  c.textAlign = 'right';
  c.fillText('AGUDO', bx + bw, y + 70);
  c.textAlign = 'center';
  c.fillStyle = v.cor1;
  c.fillText('sua voz mora aqui', mx, y - 22);

  // selos
  y += 120;
  // só coisas boas no cartão: o que ainda precisa treinar fica na ficha
  const selos: string[] = [];
  const md = r.medidas;
  if (m.timbre) selos.push(`🎨 ${COR_DA_VOZ[m.timbre.descricao].valor}`);
  const ext = Math.round(md.util?.extensao ?? md.extensao);
  if (ext >= 12) selos.push(`🪜 ${ext + 1} notas`);
  if (md.folego && md.folego.segundos >= (fem ? 10 : 12)) selos.push(`🌬️ Fôlego ${Math.round(md.folego.segundos)}s`);
  if (m.notaAfinacao !== undefined && m.notaAfinacao >= 60) selos.push(`🎯 Afinação ${m.notaAfinacao}`);
  if (!selos.length) selos.push('🌱 Voz em crescimento');
  const lista = selos.slice(0, 3);
  let fonte = 32;
  const medir = () => {
    c.font = `bold ${fonte}px system-ui, sans-serif`;
    return lista.map((t) => c.measureText(t).width + 44);
  };
  let larg = medir();
  while (larg.reduce((a, b) => a + b, 0) + 16 * (lista.length - 1) > pw - 60 && fonte > 22) {
    fonte -= 2;
    larg = medir();
  }
  let sx = W / 2 - (larg.reduce((a, b) => a + b, 0) + 16 * (lista.length - 1)) / 2;
  lista.forEach((t, i) => {
    c.fillStyle = '#eef3fa';
    caixa(c, sx, y - fonte - 12, larg[i]!, fonte + 34, (fonte + 34) / 2);
    c.fill();
    c.fillStyle = '#10223f';
    c.fillText(t, sx + larg[i]! / 2, y);
    sx += larg[i]! + 16;
  });

  // dupla de voz
  const pares = matchesDe(m, todos).filter((x) => x.pontos >= 65).slice(0, 2);
  y += 85;
  c.font = 'bold 34px system-ui, sans-serif';
  c.fillStyle = '#10223f';
  if (pares.length) {
    c.fillText(`🤝 Sua voz combina com: ${pares.map((x) => x.b.nome.split(' ')[0]).join(' e ')}`, W / 2, y);
    y += 60;
  }
  // dica
  c.fillStyle = '#fff6dc';
  caixa(c, px + 50, y - 40, pw - 100, 130, 26);
  c.fill();
  c.fillStyle = '#6b4e00';
  c.font = '30px system-ui, sans-serif';
  let dy = y + 2;
  for (const l of quebrar(c, `💡 ${sobre.dica}`, pw - 160).slice(0, 3)) {
    c.fillText(l, W / 2, dy);
    dy += 40;
  }

  // logo pequeno no canto do painel
  const logo = new Image();
  logo.src = '/logo.webp';
  await logo.decode().catch(() => undefined);
  if (logo.complete && logo.naturalWidth) c.drawImage(logo, px + 24, py + 24, 120, 120 * (logo.naturalHeight / logo.naturalWidth));

  // rodapé
  c.fillStyle = '#fff';
  c.font = 'bold 44px system-ui, sans-serif';
  c.fillText(`${fem ? 'Bem-vinda' : 'Bem-vindo'} ao naipe ${fem ? 'das' : 'dos'} ${NOME_NAIPE[n]}! 💖`, W / 2, H - 110);
  c.font = 'italic 32px system-ui, sans-serif';
  c.fillText('"Cantarei ao Senhor enquanto eu viver." Salmos 104:33', W / 2, H - 50);
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
}

/** Cartão bonito da voz, com botão para mandar no WhatsApp como imagem. */
export function CartaoVoz({ membro, todos = [] }: { membro: Membro; todos?: Membro[] }) {
  const [msg, setMsg] = useState('');
  const n = naipeDe(membro);
  if (!n || !membro.resultado) return null;
  const v = VISUAL[n];

  async function compartilhar() {
    setMsg('');
    const blob = await gerarImagem(membro, n!, todos);
    const texto = `🎉 ${membro.nome.split(' ')[0]}, você descobriu a sua voz: ${NAIPE_SINGULAR[n!]}! Que alegria ter você no Coral Restaurar. 🎶`;
    if (blob) {
      const arq = new File([blob], `voz-${membro.nome}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [arq] })) {
        try {
          await navigator.share({ files: [arq], text: texto });
          return;
        } catch {
          return; // cancelado
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = arq.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setMsg('Imagem salva no celular. É só enviar pelo WhatsApp.');
    }
  }

  return (
    <div className="cartao-voz" style={{ background: `linear-gradient(135deg, ${v.cor1}, ${v.cor2})` }}>
      <span className="cv-icone">{v.icone}</span>
      <div>
        <small>{membro.nome}</small>
        <strong>{NAIPE_SINGULAR[n]}</strong>
      </div>
      <button className="cv-botao" onClick={() => void compartilhar()}>
        📤 Enviar cartão
      </button>
      {msg && <p className="cv-msg">{msg}</p>}
    </div>
  );
}
