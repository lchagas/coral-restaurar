import { useState } from 'react';
import { naipeDe, NAIPE_SINGULAR, type Membro } from '../features/voz/agrupar';
import { NOME_TIPO, type Naipe } from '../features/voz/classificar';
import { DICAS_TIPO } from '../features/voz/cuidados';
import { nomeNota } from '../features/voz/pitch';

const VISUAL: Record<Naipe, { icone: string; cor1: string; cor2: string }> = {
  soprano: { icone: '🕊️', cor1: '#e0457b', cor2: '#f59bb8' },
  contralto: { icone: '🌿', cor1: '#6a3fb5', cor2: '#a77ce8' },
  tenor: { icone: '☀️', cor1: '#0f6fb8', cor2: '#4fb0ef' },
  baixo: { icone: '⛰️', cor1: '#1f7a2b', cor2: '#5cc06a' },
};

/** Desenha o cartão da voz num canvas (1080x1350, formato de post) e devolve como imagem PNG. */
async function gerarImagem(m: Membro, n: Naipe): Promise<Blob | null> {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  if (!c) return null;
  const v = VISUAL[n];
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, v.cor1);
  g.addColorStop(1, v.cor2);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.95)';
  c.beginPath();
  if (c.roundRect) c.roundRect(70, 260, W - 140, H - 400, 48);
  else c.rect(70, 260, W - 140, H - 400); // celulares antigos
  c.fill();
  const logo = new Image();
  logo.src = '/logo.webp';
  await logo.decode().catch(() => undefined);
  if (logo.complete && logo.naturalWidth) c.drawImage(logo, W / 2 - 150, 300, 300, 300 * (logo.naturalHeight / logo.naturalWidth));
  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.font = 'bold 64px system-ui, sans-serif';
  c.fillText(m.nome, W / 2, 140);
  c.font = '44px system-ui, sans-serif';
  c.fillText('Coral Restaurar', W / 2, 210);
  c.font = '140px system-ui, sans-serif';
  c.fillText(v.icone, W / 2, 720);
  c.fillStyle = v.cor1;
  c.font = 'bold 120px system-ui, sans-serif';
  c.fillText(NAIPE_SINGULAR[n], W / 2, 880);
  const r = m.resultado!;
  c.fillStyle = '#10223f';
  c.font = '40px system-ui, sans-serif';
  if (r.tipo !== n) c.fillText(`Tipo de voz: ${NOME_TIPO[r.tipo]}`, W / 2, 950);
  const md = r.medidas;
  c.fillText(`Alcance: ${nomeNota(md.util?.grave ?? md.grave).split(' ')[0]} a ${nomeNota(md.util?.agudo ?? md.agudo).split(' ')[0]}`, W / 2, 1020);
  c.font = 'italic 34px system-ui, sans-serif';
  c.fillStyle = '#5d6b80';
  c.fillText(DICAS_TIPO[r.tipo].papel, W / 2, 1090);
  c.fillStyle = '#fff';
  c.font = 'italic 36px system-ui, sans-serif';
  c.fillText('"Tudo quanto tem fôlego louve ao Senhor." Sl 150:6', W / 2, H - 60);
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
}

/** Cartão bonito da voz, com botão para mandar no WhatsApp como imagem. */
export function CartaoVoz({ membro }: { membro: Membro }) {
  const [msg, setMsg] = useState('');
  const n = naipeDe(membro);
  if (!n || !membro.resultado) return null;
  const v = VISUAL[n];

  async function compartilhar() {
    setMsg('');
    const blob = await gerarImagem(membro, n!);
    const texto = `🎶 ${membro.nome} canta no naipe ${NAIPE_SINGULAR[n!]} do Coral Restaurar!`;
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
        📤 Enviar
      </button>
      {msg && <p className="cv-msg">{msg}</p>}
    </div>
  );
}
