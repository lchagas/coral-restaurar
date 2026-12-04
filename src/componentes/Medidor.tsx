import { nomeNota } from '../features/voz/pitch';
import type { AoVivo } from '../features/voz/gravador';

/** Nota ao vivo + barra de volume + mais grave/mais aguda alcançadas. */
export function Medidor({ aoVivo, min, max }: { aoVivo: AoVivo; min?: number; max?: number }) {
  const vol = Math.min(1, aoVivo.rms * 6);
  return (
    <div className="medidor">
      <div className="nota-viva">{aoVivo.midi ? nomeNota(aoVivo.midi).split(' ')[0] : '…'}</div>
      <div className="vol">
        <div className={`vol-barra ${vol > 0.9 ? 'alto' : ''}`} style={{ width: `${vol * 100}%` }} />
      </div>
      {(min !== undefined || max !== undefined) && (
        <div className="alcance">
          {min !== undefined && <span>⬇ {nomeNota(min)}</span>}
          {max !== undefined && <span>⬆ {nomeNota(max)}</span>}
        </div>
      )}
    </div>
  );
}
