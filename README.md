# Coral Restaurar

App (PWA, instalável no celular) para o regente do coral fazer a **divisão de vozes**:
cadastra cada pessoa, grava a leitura de um texto e um pouco de canto, e o app sugere o naipe
(soprano, contralto, tenor, baixo), mostra extensão e timbre, monta a divisão do coro
(quem canta junto e quem não deve ficar perto), faz **teste de afinação** com dicas e traz **exercícios/vocalizes**.

> A classificação é uma **sugestão**. A palavra final é do regente (dá para confirmar/trocar o naipe na ficha).

## Rodar no computador

```bash
npm install
npm run dev     # sem .env.local = modo demonstração (dados só no aparelho)
npm test
```

## Configurar (uma vez)

1. **Supabase**: crie um projeto novo. Em *SQL Editor*, rode `supabase/migrations/0001_membros.sql`.
2. Em *Authentication → Sign In / Providers*, desligue "Allow new users to sign up".
3. Em *Authentication → Users → Add user*, crie o administrador com e-mail `luciano@coral-restaurar.local`
   (ou qualquer e-mail) e uma senha. No app, o usuário é `luciano` (o domínio é completado sozinho).
4. **Netlify**: importe este repositório. Em `netlify.toml`, preencha `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` (a chave *publishable*, nunca a *secret*).

## Como funciona a análise

- `src/features/voz/pitch.ts`: detecta a nota (algoritmo YIN) em pedaços de ~46 ms e descarta ruído.
- `classificar.ts`: compara grave, agudo, região confortável e voz falada com extensões típicas de coro amador.
- `agrupar.ts`: monta os naipes, sugere 1ª/2ª voz, separa pessoas inseguras na afinação e afasta vozes "de fronteira" do naipe vizinho.
- `avaliar.ts`: o app toca 5 notas, a pessoa repete; mede desvio em cents, estabilidade e volume (comparado à própria fala).
- `timbre.ts`: brilho do som (aproximado; depende do microfone).
