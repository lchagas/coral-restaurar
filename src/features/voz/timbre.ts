import { rms } from './pitch';

/**
 * Timbre aproximado pelo "brilho" do som (centroide espectral relativo à nota cantada).
 * O microfone do celular influencia, então é uma descrição aproximada, para comparar pessoas
 * gravadas no MESMO aparelho e na mesma distância.
 */
export interface Timbre {
  brilho: number; // centroide / f0 (adimensional)
  descricao: 'escuro' | 'equilibrado' | 'claro';
  texto: string;
}

function fftMag(re: Float32Array): Float32Array {
  const n = re.length;
  const im = new Float32Array(n);
  const r = Float32Array.from(re);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [r[i], r[j]] = [r[j]!, r[i]!];
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
        const a = i + k, b = i + k + len / 2;
        const tr = r[b]! * wr - im[b]! * wi, ti = r[b]! * wi + im[b]! * wr;
        r[b] = r[a]! - tr; im[b] = im[a]! - ti;
        r[a] = r[a]! + tr; im[a] = im[a]! + ti;
      }
    }
  }
  const mag = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) mag[i] = Math.hypot(r[i]!, im[i]!);
  return mag;
}

export function analisarTimbre(samples: Float32Array, sampleRate: number, f0Hz: number): Timbre | undefined {
  const N = 4096;
  const razoes: number[] = [];
  for (let i = 0; i + N <= samples.length && razoes.length < 60; i += N) {
    const f = samples.subarray(i, i + N);
    if (rms(f) < 0.02) continue;
    const jan = new Float32Array(N);
    for (let k = 0; k < N; k++) jan[k] = f[k]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (N - 1)));
    const mag = fftMag(jan);
    let s = 0, sw = 0;
    const maxBin = Math.floor((5000 / sampleRate) * N);
    for (let b = 1; b < Math.min(mag.length, maxBin); b++) {
      s += mag[b]!;
      sw += mag[b]! * ((b * sampleRate) / N);
    }
    if (s > 0) razoes.push(sw / s / f0Hz);
  }
  if (razoes.length < 3) return undefined;
  razoes.sort((a, b) => a - b);
  const brilho = razoes[Math.floor(razoes.length / 2)]!;
  if (brilho < 2.6)
    return { brilho, descricao: 'escuro', texto: 'Timbre mais escuro e aveludado: voz "redonda", cheia, que dá corpo ao naipe.' };
  if (brilho > 4.2)
    return { brilho, descricao: 'claro', texto: 'Timbre claro e brilhante: voz que "aparece" fácil. Cuidado para não sobressair no naipe.' };
  return { brilho, descricao: 'equilibrado', texto: 'Timbre equilibrado: mistura bem com o naipe.' };
}
