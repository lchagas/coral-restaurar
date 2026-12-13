import { useState } from 'react';
import type { Tela } from '../App';
import type { Membro } from '../features/voz/agrupar';
import { CONHECA, explicarVoz } from '../features/voz/simples';
import { EXERCICIOS } from '../features/voz/exercicios';
import { tocarSequencia } from '../features/voz/som';

const LARGURA = { bom: 92, medio: 62, atencao: 38 } as const;

/** "Os superpoderes da sua voz": cartões coloridos com barrinha; toque para entender. */
export function Superpoderes({ membro }: { membro: Membro }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const itens = explicarVoz(membro).filter((i) => i.titulo !== 'A troca de marcha da voz');
  if (!itens.length) return null;
  const brilho = membro.timbre?.brilho;
  const afin = membro.notaAfinacao;
  const cards = [
    ...itens.map((i) => ({
      ...i,
      valor: i.nivel === 'atencao' ? 'Crescendo 🌱' : i.valor,
      barra: i.titulo === 'A cor da sua voz' && brilho !== undefined ? -1 : i.nivel ? LARGURA[i.nivel] : 70,
    })),
    ...(afin !== undefined
      ? [{ icone: '🎯', titulo: 'Afinação', valor: `${afin} de 100`, texto: 'É o quanto você acertou as notas no teste de afinação. Com os exercícios esse número sobe!', barra: Math.max(25, afin), nivel: undefined }]
      : []),
  ];
  return (
    <div className="cartao superpoderes">
      <h3>✨ Os superpoderes da sua voz</h3>
      <p className="sub">Toque num cartão para entender.</p>
      <div className="poderes">
        {cards.map((c, k) => (
          <button key={c.titulo} className={`poder ${aberto === c.titulo ? 'aberto' : ''}`} style={{ animationDelay: `${k * 80}ms` }} onClick={() => setAberto(aberto === c.titulo ? null : c.titulo)}>
            <span className="poder-icone">{c.icone}</span>
            <span className="poder-titulo">{c.titulo.replace('Onde sua voz fica à vontade', 'Onde canta à vontade').replace('Até onde sua voz vai', 'Alcance')}</span>
            <strong className="poder-valor">{c.valor}</strong>
            {c.barra === -1 ? (
              <span className="poder-cor">
                <i style={{ left: `${Math.max(4, Math.min(96, ((brilho! - 1.8) / 3.4) * 100))}%` }} />
              </span>
            ) : (
              <span className="poder-barra">
                <i style={{ width: `${c.barra}%`, animationDelay: `${200 + k * 80}ms` }} />
              </span>
            )}
            {aberto === c.titulo && <span className="poder-texto">{c.texto}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Toca uma melodia curtinha na altura onde a voz da pessoa fica mais à vontade. */
export function OucaSuaVoz({ membro }: { membro: Membro }) {
  const [tocando, setTocando] = useState(false);
  const c = membro.resultado?.medidas.centro;
  if (c === undefined || !Number.isFinite(c)) return null;
  const base = Math.round(c) - 3;
  const melodia = [0, 2, 4, 5, 7, 5, 4, 2, 0].map((x) => base + x);
  async function tocar() {
    setTocando(true);
    await tocarSequencia(melodia, 0.42).catch(() => undefined);
    setTocando(false);
  }
  return (
    <div className="cartao ouca">
      <div>
        <h3>🎧 Ouça onde a sua voz brilha</h3>
        <p className="sub">Essas notas estão na altura em que você canta mais à vontade. Toque e cante junto com <b className="silaba">LÁ</b>!</p>
      </div>
      <button className={`btn-tocar ${tocando ? 'tocando' : ''}`} onClick={() => void tocar()} disabled={tocando} aria-label="Tocar">
        {tocando ? '🎶' : '▶'}
      </button>
    </div>
  );
}

/** Curiosidades da voz em cartões que deslizam para o lado. */
export function Curiosidades({ membro }: { membro: Membro }) {
  const r = membro.resultado;
  if (!r) return null;
  const k = CONHECA[r.tipo];
  const cards = [
    { icone: '✨', titulo: 'Curiosidade', texto: k.curiosidade, cor: 'c1' },
    { icone: '🤯', titulo: 'Você sabia?', texto: k.voceSabia, cor: 'c2' },
    { icone: '🌟', titulo: 'Vozes famosas como a sua', texto: k.famosos, cor: 'c3' },
    ...k.diaADia.map((d, i) => ({ icone: '📅', titulo: i === 0 ? 'No seu dia a dia' : 'Mais uma dica', texto: d, cor: 'c4' })),
  ];
  return (
    <div className="curiosidades">
      <p className="curio-dica">Deslize para o lado 👉</p>
      <div className="curio-trilho">
        {cards.map((c) => (
          <div key={c.titulo + c.texto} className={`curio ${c.cor}`}>
            <span className="curio-icone">{c.icone}</span>
            <strong>{c.titulo}</strong>
            <p>{c.texto}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const DIA = 86_400_000;
const semanaAtual = () => Math.floor((Date.now() / DIA + 3) / 7); // semanas começando na segunda
const diaDaSemana = () => (new Date().getDay() + 6) % 7; // 0 = segunda

/** Um exercício por semana, diferente para cada pessoa, com bolinhas para marcar os dias. */
export function DesafioDaSemana({ membro, ir }: { membro: Membro; ir: (t: Tela) => void }) {
  const sem = semanaAtual();
  const chave = `coral:desafio:${membro.id}:${sem}`;
  const [feitos, setFeitos] = useState<number[]>(() => JSON.parse(localStorage.getItem(chave) ?? '[]') as number[]);
  const pool = EXERCICIOS.filter((e) => e.grupo !== 'juntos');
  let h = 0;
  for (const ch of membro.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const ex = pool[(sem + h) % pool.length]!;
  const hoje = diaDaSemana();
  const fezHoje = feitos.includes(hoje);
  const marcar = () => {
    const n = fezHoje ? feitos.filter((d) => d !== hoje) : [...feitos, hoje];
    setFeitos(n);
    localStorage.setItem(chave, JSON.stringify(n));
  };
  const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  return (
    <div className="cartao desafio">
      <span className="desafio-selo">🏆 Desafio da semana</span>
      <h3>{ex.nome}</h3>
      <p>{ex.objetivo}</p>
      <div className="desafio-dias">
        {DIAS.map((d, i) => (
          <span key={i} className={`${feitos.includes(i) ? 'feito' : ''} ${i === hoje ? 'hoje' : ''}`}>
            {feitos.includes(i) ? '✓' : d}
          </span>
        ))}
      </div>
      <p className="sub">
        {feitos.length >= 5 ? '🎉 Uau! Desafio cumprido. Sua voz agradece!' : `Faça 2 minutinhos por dia. Meta: 5 dias. Você já fez ${feitos.length}.`}
      </p>
      <div className="desafio-botoes">
        <button className={`btn ${fezHoje ? '' : 'primario'}`} onClick={marcar}>
          {fezHoje ? '↩ Desmarcar hoje' : '✅ Fiz hoje!'}
        </button>
        <button className="btn" onClick={() => ir({ nome: 'exercicios', destaque: ex.id })}>
          Como fazer ›
        </button>
      </div>
    </div>
  );
}

/** Lembrete para refazer o teste: a voz muda com o treino. */
export function ProximoTeste({ membro, ir }: { membro: Membro; ir: (t: Tela) => void }) {
  const quando = membro.testadoEm ?? membro.criadoEm;
  if (!quando) return null;
  const proximo = new Date(new Date(quando).getTime() + 90 * DIA);
  const faltam = Math.ceil((proximo.getTime() - Date.now()) / DIA);
  return (
    <div className={`cartao proximo-teste ${faltam <= 0 ? 'chegou' : ''}`}>
      <span className="pt-icone">📅</span>
      <div>
        {faltam > 0 ? (
          <>
            <strong>Próximo teste: {proximo.toLocaleDateString('pt-BR')}</strong>
            <p className="sub">Com os exercícios, a voz cresce! Daqui a {faltam} dias, refaça o teste e veja o quanto você evoluiu.</p>
          </>
        ) : (
          <>
            <strong>Já faz 3 meses do seu teste! 🎉</strong>
            <p className="sub">Que tal refazer e ver o quanto sua voz cresceu?</p>
            <button className="btn primario" onClick={() => ir({ nome: 'refazer', membro })}>
              🔁 Refazer o teste
            </button>
          </>
        )}
      </div>
    </div>
  );
}
