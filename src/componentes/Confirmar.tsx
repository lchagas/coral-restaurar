import { useState } from 'react';

/** Janela de confirmação (no lugar do confirm() do navegador, que fica feio e trava no app instalado). */
export function Confirmar({ titulo, texto, botao, aoConfirmar, aoCancelar }: { titulo: string; texto: string; botao: string; aoConfirmar: () => Promise<void> | void; aoCancelar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  return (
    <div className="modal-fundo" onClick={aoCancelar}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h3>{titulo}</h3>
        <p>{texto}</p>
        {erro && <p className="msg-erro">{erro}</p>}
        <button
          className="btn perigo-cheio"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            try {
              await aoConfirmar();
            } catch {
              setErro('Não consegui concluir. Verifique a internet e tente de novo.');
              setOcupado(false);
            }
          }}
        >
          {ocupado ? 'Aguarde…' : botao}
        </button>
        <button className="btn" disabled={ocupado} onClick={aoCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
