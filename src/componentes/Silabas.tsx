/**
 * Destaca em vermelho e negrito o que é para cantar ("LÁ", "UUU"...), pedido do Luciano:
 * quem não lê partitura precisa ver na hora o som que vai fazer.
 * Qualquer trecho curto entre aspas no texto vira destaque.
 */
export function Silabas({ texto }: { texto: string }) {
  const partes = texto.split(/"([^"]{1,14})"/);
  return (
    <>
      {partes.map((p, i) =>
        i % 2 ? (
          <b key={i} className="silaba">
            {p.toUpperCase()}
          </b>
        ) : (
          p
        ),
      )}
    </>
  );
}
