import { detectarPitch, hzParaMidi, rms } from './pitch';

/**
 * Grava do microfone com o processamento do celular DESLIGADO
 * (cancelamento de eco, redução de ruído e ganho automático mudam a nota e o volume).
 */
export interface Gravacao {
  samples: Float32Array;
  sampleRate: number;
  clipados: number; // pedaços que estouraram (voz alta demais/grito)
}

export interface AoVivo {
  midi: number | null;
  rms: number;
}

export class Gravador {
  private ctx?: AudioContext;
  private stream?: MediaStream;
  private node?: ScriptProcessorNode;
  private partes: Float32Array[] = [];
  private clipados = 0;

  async iniciar(aoVivo?: (v: AoVivo) => void): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
    });
    this.ctx = new AudioContext();
    await this.ctx.resume();
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.node = this.ctx.createScriptProcessor(2048, 1, 1);
    this.partes = [];
    this.clipados = 0;
    const sr = this.ctx.sampleRate;
    this.node.onaudioprocess = (e) => {
      const d = new Float32Array(e.inputBuffer.getChannelData(0));
      this.partes.push(d);
      let pico = 0;
      for (let i = 0; i < d.length; i++) pico = Math.max(pico, Math.abs(d[i]!));
      if (pico > 0.98) this.clipados++;
      if (aoVivo) {
        const p = detectarPitch(d, sr, { rmsMin: 0.01 });
        aoVivo({ midi: p && p.clareza > 0.8 ? hzParaMidi(p.freq) : null, rms: rms(d) });
      }
    };
    src.connect(this.node);
    this.node.connect(this.ctx.destination); // necessário no Safari para o processador rodar
  }

  async parar(): Promise<Gravacao> {
    const sampleRate = this.ctx?.sampleRate ?? 44100;
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    await this.ctx?.close();
    const total = this.partes.reduce((s, p) => s + p.length, 0);
    const samples = new Float32Array(total);
    let o = 0;
    for (const p of this.partes) {
      samples.set(p, o);
      o += p.length;
    }
    this.partes = [];
    return { samples, sampleRate, clipados: this.clipados };
  }
}

/** Volume típico (percentil 80) dos trechos com som, para comparar fala x canto. */
export function volumeTipico(g: Gravacao): number {
  const tam = Math.round(g.sampleRate * 0.05);
  const v: number[] = [];
  for (let i = 0; i + tam <= g.samples.length; i += tam) {
    const r = rms(g.samples.subarray(i, i + tam));
    if (r > 0.005) v.push(r);
  }
  v.sort((a, b) => a - b);
  return v[Math.floor(v.length * 0.8)] ?? 0;
}

export function volumesPorTrecho(g: Gravacao): number[] {
  const tam = Math.round(g.sampleRate * 0.05);
  const v: number[] = [];
  for (let i = 0; i + tam <= g.samples.length; i += tam) {
    const r = rms(g.samples.subarray(i, i + tam));
    if (r > 0.005) v.push(r);
  }
  return v;
}
