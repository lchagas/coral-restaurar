/** Medidor tipo velocímetro (0 a 100) em SVG. */
export function Velocimetro({ valor, rotulo }: { valor: number; rotulo?: string }) {
  const v = Math.max(0, Math.min(100, valor));
  const ang = Math.PI * (1 - v / 100); // 180° (0) → 0° (100)
  const cx = 100, cy = 100, r = 80;
  const px = cx + r * 0.62 * Math.cos(ang), py = cy - r * 0.62 * Math.sin(ang);
  const arco = (de: number, ate: number) => {
    const a1 = Math.PI * (1 - de / 100), a2 = Math.PI * (1 - ate / 100);
    return `M ${cx + r * Math.cos(a1)} ${cy - r * Math.sin(a1)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a2)} ${cy - r * Math.sin(a2)}`;
  };
  const cor = v >= 80 ? '#2e9b3a' : v >= 55 ? '#f2b50f' : '#d93a3a';
  return (
    <div className="velocimetro">
      <svg viewBox="0 0 200 150" role="img" aria-label={`${Math.round(v)} de 100`}>
        <path d={arco(0, 55)} stroke="#f6c9c9" strokeWidth={16} fill="none" />
        <path d={arco(55, 80)} stroke="#fde7a6" strokeWidth={16} fill="none" />
        <path d={arco(80, 100)} stroke="#c8ecd0" strokeWidth={16} fill="none" />
        <path d={arco(0, Math.max(0.5, v))} stroke={cor} strokeWidth={16} fill="none" strokeLinecap="round" className="arco-valor" />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="#10223f" strokeWidth={4} strokeLinecap="round" className="ponteiro" />
        <circle cx={cx} cy={cy} r={7} fill="#10223f" />
        <text x={cx} y={cy + 44} textAnchor="middle" fontSize={34} fontWeight={800} fill="#10223f">
          {Math.round(v)}
        </text>
      </svg>
      {rotulo && <p className="vel-rotulo">{rotulo}</p>}
    </div>
  );
}
