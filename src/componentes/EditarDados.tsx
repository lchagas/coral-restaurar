import { useState } from 'react';
import { NAIPE_SINGULAR, type Membro, type Voz } from '../features/voz/agrupar';
import type { Naipe } from '../features/voz/classificar';
import { INSTRUMENTO } from '../features/voz/simples';
import { salvarMembro } from '../lib/dados';

const VOZES: Record<Membro['genero'], Voz[]> = { feminino: ['soprano', 'mezzo', 'contralto'], masculino: ['tenor', 'baritono', 'baixo'] };
/** Naipe do coro a 4 vozes que combina com a voz escolhida. */
export function naipe4(v: Voz, atual?: Naipe): Naipe {
  if (v === 'mezzo') return atual === 'soprano' || atual === 'contralto' ? atual : 'contralto';
  if (v === 'baritono') return atual === 'tenor' || atual === 'baixo' ? atual : 'baixo';
  return v as Naipe;
}

/**
 * Corrigir o cadastro sem perder o teste: nome e idade (o próprio membro ou o regente);
 * gênero e voz só o regente (a voz escolhida por ele vale mais que a do teste).
 */
export function EditarDados({ membro, regente, aoFechar, aoSalvar }: { membro: Membro; regente: boolean; aoFechar: () => void; aoSalvar: () => Promise<void> }) {
  const [nome, setNome] = useState(membro.nome);
  const [idade, setIdade] = useState(membro.idade?.toString() ?? '');
  const [genero, setGenero] = useState(membro.genero);
  const [voz, setVoz] = useState<Voz | undefined>(membro.resultado?.tipo);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const vozOk = !membro.resultado || (voz && VOZES[genero].includes(voz));

  async function salvar() {
    if (!nome.trim()) return setErro('Escreva o nome.');
    if (!vozOk) return setErro('Escolha a voz.');
    setSalvando(true);
    setErro('');
    const n = idade ? Number(idade) : undefined;
    const m: Membro = { ...membro, nome: nome.trim().replace(/\s+/g, ' '), idade: n && n > 0 ? n : undefined, genero };
    if (regente && membro.resultado && voz && (voz !== membro.resultado.tipo || genero !== membro.genero)) {
      const n4 = naipe4(voz, membro.resultado.naipe);
      m.resultado = { ...membro.resultado, tipo: voz, naipe: n4, fronteira: null };
      m.naipeConfirmado = n4;
      m.vozEscolhida = voz;
    }
    try {
      await salvarMembro(m);
      await aoSalvar();
      aoFechar();
    } catch {
      setErro('Não consegui salvar. Confira a internet e tente de novo.');
      setSalvando(false);
    }
  }

  return (
    <div className="modal-fundo" onClick={aoFechar}>
      <div className="modal folha editar-dados" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>✏️ Corrigir dados</h3>
        <p className="sub">O teste de voz e a ficha continuam guardados. Só muda o que você corrigir aqui.</p>
        <label>
          Nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
        </label>
        <label>
          Idade
          <input type="number" inputMode="numeric" min={5} max={110} value={idade} onChange={(e) => setIdade(e.target.value)} placeholder="Ex.: 35" />
        </label>
        {regente && (
          <>
            <div className="rotulo">Gênero da voz</div>
            <div className="opcoes">
              <button className={`opcao ${genero === 'feminino' ? 'sel' : ''}`} onClick={() => setGenero('feminino')}>
                👩 Feminina
              </button>
              <button className={`opcao ${genero === 'masculino' ? 'sel' : ''}`} onClick={() => setGenero('masculino')}>
                👨 Masculina
              </button>
            </div>
            {membro.resultado && (
              <>
                <div className="rotulo">Voz {membro.resultado.tipo === voz && genero === membro.genero ? '(a do teste)' : '(escolhida por você)'}</div>
                <div className="opcoes">
                  {VOZES[genero].map((v) => (
                    <button key={v} className={`opcao ${v} ${voz === v ? 'sel' : ''}`} onClick={() => setVoz(v)}>
                      {INSTRUMENTO[v].icone} {NAIPE_SINGULAR[v]}
                    </button>
                  ))}
                </div>
                {voz !== membro.resultado.tipo && vozOk && <p className="sub aviso-voz">A voz que você escolher passa a valer no Mapa, no Match e na ficha.</p>}
              </>
            )}
          </>
        )}
        {erro && <p className="erro">{erro}</p>}
        <button className="btn primario grande" disabled={salvando} onClick={() => void salvar()}>
          {salvando ? 'Salvando…' : '✔ Salvar'}
        </button>
        <button className="link" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
