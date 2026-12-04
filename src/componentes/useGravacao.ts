import { useEffect, useRef, useState } from 'react';
import { Gravador, type AoVivo, type Gravacao } from '../features/voz/gravador';

/** Liga/desliga o microfone e mostra a nota ao vivo. Para sozinho após `maxSeg`. */
export function useGravacao(maxSeg = 30) {
  const g = useRef<Gravador | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const resolver = useRef<((g: Gravacao) => void) | null>(null);
  const [gravando, setGravando] = useState(false);
  const [aoVivo, setAoVivo] = useState<AoVivo>({ midi: null, rms: 0 });
  const [seg, setSeg] = useState(0);
  const [erro, setErro] = useState('');

  useEffect(() => () => void g.current?.parar(), []);

  async function iniciar(): Promise<Gravacao | null> {
    setErro('');
    const gr = new Gravador();
    g.current = gr;
    try {
      await gr.iniciar((v) => setAoVivo(v));
    } catch {
      setErro('Não consegui usar o microfone. Libere o acesso ao microfone nas permissões do navegador.');
      return null;
    }
    setGravando(true);
    setSeg(0);
    const t0 = Date.now();
    timer.current = window.setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      setSeg(s);
      if (s >= maxSeg) void parar();
    }, 200);
    return new Promise((r) => (resolver.current = r));
  }

  async function parar() {
    window.clearInterval(timer.current);
    const gr = g.current;
    g.current = null;
    if (!gr) return;
    const res = await gr.parar();
    setGravando(false);
    setAoVivo({ midi: null, rms: 0 });
    resolver.current?.(res);
    resolver.current = null;
  }

  return { gravando, aoVivo, seg, erro, iniciar, parar };
}
