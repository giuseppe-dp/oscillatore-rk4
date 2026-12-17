# Oscillatore Forzato & Risonanza (RK4)

Simulatore interattivo dell'oscillatore armonico smorzato con forzante sinusoidale:

$$\ddot{x} + \alpha \dot{x} + \omega_0^2 x = F_0 \sin(\omega t)$$

Porting interattivo in **React + TypeScript + HTML5 Canvas** dell'esercizio di Laboratorio di Tecniche Numeriche (`lezione 8 / esercizio8.4`).

## Funzionalità
- **Integratore Runge-Kutta 4 (RK4)** e confronto live con **Eulero**.
- **Animazione fisica** massa-molla-smorzatore con vettore forzante in tempo reale.
- **Grafico temporale $x(t)$** con confronto RK4 vs Eulero.
- **Curva di risonanza $A(\omega)$** (campionamento numerico RK4 + curva analitica) con selezione interattiva di $\omega$ al click.
- **Spazio delle fasi $(x, v)$** per osservare transitorio e ciclo limite.

## Sviluppo & Build
```bash
npm install
npm run dev
npm run build
```

L'output statico in `dist/` è pronto per essere pubblicato su Cloudflare Pages, GitHub Pages o Vercel e collegato come progetto esterno in `HubProjects`.
