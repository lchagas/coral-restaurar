import type { Tela } from '../App';
import type { Membro } from '../features/voz/agrupar';
import { etapasARefazer } from '../features/voz/recalcular';

/**
 * Convite carinhoso para refazer só a subida/descida quando ela não mediu a voz inteira
 * (ex.: no teste antigo a pessoa segurou uma nota só na "sirene").
 */
export function RefazerEscada({ membro, ir, compacto }: { membro: Membro; ir: (t: Tela) => void; compacto?: boolean }) {
  const etapas = etapasARefazer(membro);
  if (!etapas.length) return null;
  return (
    <div className="cartao refazer-escada">
      <h3>🪜 Falta só um pouquinho!</h3>
      {!compacto && (
        <p>
          O teste ficou mais preciso: agora o celular <strong>guia a sua voz</strong> nota por nota e confere se ouviu voz suficiente. Para o resultado ficar
          certinho, refaça só {etapas.length > 1 ? 'estas partes (1 minutinho cada)' : 'esta parte (1 minutinho)'}:
        </p>
      )}
      <div className="botoes">
        {etapas.map((e) => (
          <button key={e} className="btn primario" onClick={() => ir({ nome: 'refazer', membro, apenas: e })}>
            {{ musica: '🎵 Cantar o louvor', subir: '⬆ Subindo a escada', descer: '⬇ Descendo a escada' }[e]}
          </button>
        ))}
      </div>
    </div>
  );
}
