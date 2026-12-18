# Oscillatore Forzato & Risonanza (RK4)

Simulatore interattivo dell'oscillatore armonico smorzato con forzante sinusoidale, sviluppato in **React + TypeScript + HTML5 Canvas**:

$$\ddot{x} + \alpha \dot{x} + \omega_0^2 x = F_0 \sin(\omega t)$$

---

## 1. Obiettivo del progetto

Questo progetto nasce per studiare e visualizzare in tempo reale il comportamento di un **oscillatore armonico smorzato e forzato**, unendo l'analisi fisica del moto all'affidabilità dei metodi di integrazione numerica. In particolare, il simulatore permette di:

1. **Integrare numericamente l'equazione del moto** con il metodo di **Runge-Kutta del 4° ordine (RK4)** partendo da condizioni iniziali $(x_0, v_0) = (0, 0)$ e confrontarne stabilità e accuratezza con il metodo di **Eulero esplicito** al variare del passo temporale $h$.
2. **Distinguere transitorio e regime stazionario**: osservare come la risposta iniziale (legata alle condizioni iniziali e alla frequenza propria smorzata) decada esponenzialmente su una scala temporale controllata da $\alpha$, lasciando spazio all'oscillazione permanente alla frequenza della forzante $\omega$.
3. **Ricostruire la curva di risonanza $A(\omega)$**: eseguire una scansione della pulsazione forzante $\omega$ attorno a $\omega_0$, attendere l'esaurimento del transitorio, misurare numericamente l'ampiezza massima raggiunta a regime e confrontarla con la curva analitica teorica.
4. **Esplorare lo spazio delle fasi $(x, v)$**: visualizzare la traiettoria che parte dall'origine, descrive una spirale durante il transitorio e converge infine su un **ciclo limite** chiuso in regime stazionario.

---

## 2. Modello fisico e riduzione al 1° ordine

L'equazione differenziale del secondo ordine che descrive il sistema (per unità di massa) è:

$$\ddot{x} + \alpha \dot{x} + \omega_0^2 x = F_0 \sin(\omega t)$$

| Parametro | Simbolo | Unità | Significato fisico |
| :--- | :---: | :---: | :--- |
| Pulsazione naturale | $\omega_0$ | $\text{rad/s}$ | Frequenza propria dell'oscillatore non smorzato ($\sqrt{k/m}$) |
| Pulsazione forzante | $\omega$ | $\text{rad/s}$ | Frequenza della forza esterna sinusoidale |
| Smorzamento | $\alpha$ | $\text{s}^{-1}$ | Coefficiente di attrito viscoso per unità di massa |
| Ampiezza forzante | $F_0$ | $\text{m/s}^2$ | Ampiezza della forza esterna per unità di massa |
| Passo temporale | $h$ | $\text{s}$ | Intervallo di discretizzazione $\Delta t$ dell'integratore |

### Riduzione a sistema del 1° ordine

Qualsiasi equazione differenziale ordinaria di ordine $n$ (sotto opportune ipotesi di continuità e Lipschitzianità che garantiscono esistenza e unicità della soluzione) può essere riscritta come **sistema di $n$ equazioni del 1° ordine**. Introducendo la velocità $v = \dot{x}$ e il vettore di stato $\mathbf{X}(t) = (x(t),\, v(t))$, l'equazione diventa:

$$\frac{d}{dt} \begin{pmatrix} x \\ v \end{pmatrix} = \begin{pmatrix} v \\ -\omega_0^2 x - \alpha v + F_0 \sin(\omega t) \end{pmatrix} = \mathbf{F}(t, \mathbf{X})$$

Questa formulazione vettoriale è implementata in `evalDerivative` all'interno di [`src/physics/oscillator.ts`](src/physics/oscillator.ts).

---

## 3. Integratori numerici: Eulero vs Runge-Kutta (RK2 & RK4)

Discretizzando il tempo su una griglia $t_n = n h$ con passo $\Delta t = h$, l'evoluzione temporale viene approssimata tramite sviluppi di Taylor.

### Metodo di Eulero esplicito (`stepEuler`)

Tronca lo sviluppo di Taylor al primo ordine:

$$\mathbf{X}_{n+1} = \mathbf{X}_n + h\,\mathbf{F}(t_n, \mathbf{X}_n)$$

- **Ordine di accuratezza**: errore locale $O(h^2)$, errore globale $O(h)$.
- **Comportamento**: per sistemi oscillatori, Eulero esplicito **non conserva l'energia** e introduce una deriva artificiale dell'ampiezza. Con passi non abbastanza piccoli (ad esempio $h = 0.08\text{ s}$ o $0.1\text{ s}$ su tempi lunghi) la soluzione diverge anziché rimanere fisicamente limitata. Nel simulatore questo comportamento è subito visibile con il preset **RK4 vs Eulero**.

### Idea di Runge-Kutta del 2° ordine (punto medio)

Combinando gli sviluppi di Taylor in avanti e indietro attorno a $t_n + h/2$ si cancella il termine del secondo ordine senza dover calcolare derivate analitiche superiori:

$$\mathbf{k}_1 = \mathbf{F}(t_n, \mathbf{X}_n), \qquad \mathbf{k}_2 = \mathbf{F}\!\left(t_n + \frac{h}{2},\, \mathbf{X}_n + \frac{h}{2}\mathbf{k}_1\right), \qquad \mathbf{X}_{n+1} = \mathbf{X}_n + h\,\mathbf{k}_2$$

con errore locale $O(h^3)$.

### Metodo di Runge-Kutta del 4° ordine (`stepRK4`)

Estende lo stesso principio con una media pesata di quattro valutazioni della derivata nell'intervallo $[t_n, t_n + h]$:

$$\begin{aligned}
\mathbf{k}_1 &= \mathbf{F}(t_n,\, \mathbf{X}_n) \\
\mathbf{k}_2 &= \mathbf{F}\!\left(t_n + \frac{h}{2},\, \mathbf{X}_n + \frac{h}{2}\mathbf{k}_1\right) \\
\mathbf{k}_3 &= \mathbf{F}\!\left(t_n + \frac{h}{2},\, \mathbf{X}_n + \frac{h}{2}\mathbf{k}_2\right) \\
\mathbf{k}_4 &= \mathbf{F}(t_n + h,\, \mathbf{X}_n + h\,\mathbf{k}_3)
\end{aligned}$$

$$\mathbf{X}_{n+1} = \mathbf{X}_n + \frac{h}{6}\left(\mathbf{k}_1 + 2\mathbf{k}_2 + 2\mathbf{k}_3 + \mathbf{k}_4\right)$$

- **Ordine di accuratezza**: errore locale $O(h^5)$, errore globale $O(h^4)$.
- **Vantaggio pratico**: a parità di passo $h$ (es. $0.08\text{ s}$ o $0.1\text{ s}$), RK4 mantiene l'orbita stabile e aderente alla soluzione fisica laddove Eulero diverge.

### Errore di troncamento vs Errore di arrotondamento (Rounding)

Ridurre indefinitamente $h$ non migliora all'infinito la precisione numerica:

- In scala log-log, l'errore di troncamento di RK4 decresce rapidamente come $h^4$.
- Al di sotto di una soglia critica (tipicamente intorno a $h \lesssim 10^{-3}\text{ s}$), il numero elevato di operazioni in virgola mobile fa emergere l'**errore di arrotondamento (rounding)** dovuto alla precisione finita della macchina, oltre a incrementare il costo computazionale.
- Il passo predefinito $h = 0.01\text{ s}$ offre il compromesso ideale tra accuratezza e fluidità interattiva a 60 FPS.

---

## 4. Transitorio, Regime Stazionario e Curva di Risonanza

La soluzione generale dell'oscillatore smorzato forzato è la somma di due contributi:

1. **Transitorio** (soluzione dell'omogenea associata): decade esponenzialmente con scala temporale $\propto 2/\alpha$.
2. **Regime stazionario** (soluzione particolare): oscillazione sinusoidale persistente alla pulsazione $\omega$ della forzante.

### Calcolo numerico di $A(\omega)$ (`computeResonanceCurve`)

Per misurare l'ampiezza a regime in funzione di $\omega$:

1. Per ciascuna pulsazione $\omega$ campionata attorno a $\omega_0$, si integra il sistema partendo da $(x, v) = (0, 0)$ e si lascia decadere il transitorio per una durata $\tau_{\text{trans}} \sim 10/\alpha$ (limitata superiormente per mantenere reattiva l'interfaccia).
2. Nella finestra di misura successiva si individuano i punti di inversione del moto tramite il cambio di segno della velocità ($v_{\text{prev}} \cdot v \le 0$) e si registra il massimo di $|x|$ come ampiezza numerica RK4.
3. I punti numerici vengono confrontati con la **curva analitica stazionaria**:

$$A(\omega) = \frac{F_0}{\sqrt{(\omega_0^2 - \omega^2)^2 + (\alpha \omega)^2}}$$

Il massimo della curva di risonanza in ampiezza non coincide esattamente con $\omega_0$, ma è leggermente spostato verso frequenze inferiori dallo smorzamento:

$$\omega_{\text{ris}} = \sqrt{\omega_0^2 - \frac{\alpha^2}{2}} \qquad \left(\text{per } \omega_0^2 > \frac{\alpha^2}{2}\right)$$

(se $\omega_0^2 \le \alpha^2/2$ il sistema è sovrasmorzato e non presenta un picco a $\omega > 0$).

---

## 5. Architettura del progetto

- [`src/physics/oscillator.ts`](src/physics/oscillator.ts): motore fisico puro (`evalDerivative`, `stepRK4`, `stepEuler`, `theoreticalAmplitude`, `resonancePeakFrequency`, `computeResonanceCurve`, `PRESETS`).
- [`src/components/OscillatorCanvas.tsx`](src/components/OscillatorCanvas.tsx): animazione massa–molla–smorzatore con vettore della forzante in tempo reale.
- [`src/components/TimeSeriesChart.tsx`](src/components/TimeSeriesChart.tsx): grafico temporale $x(t)$ con modalità `RK4`, `Eulero` o confronto sovrapposto `RK4 vs Eulero`.
- [`src/components/ResonanceChart.tsx`](src/components/ResonanceChart.tsx): curva di risonanza $A(\omega)$ (campionamento RK4 + curva analitica) con selezione interattiva di $\omega$ al click.
- [`src/components/PhaseSpaceChart.tsx`](src/components/PhaseSpaceChart.tsx): spazio delle fasi $(x, v)$ per osservare transitorio e ciclo limite.
- [`src/components/ControlPanel.tsx`](src/components/ControlPanel.tsx): controlli interattivi dei parametri, selettore integratore e preset rapidi.

---

## 6. Preset disponibili

| Preset | Parametri principali | Fenomeno osservabile |
| :--- | :--- | :--- |
| **Risonanza** | $\omega = \omega_0 = 10\text{ rad/s}$, $\alpha = 0.033$, $h = 0.01\text{ s}$ | Crescita dell'ampiezza fino al regime di risonanza |
| **Battimenti** | $\omega_0 = 10$, $\omega = 9.2\text{ rad/s}$, $\alpha = 0.04$ | Modulazione periodica dell'inviluppo dovuta a $\omega \approx \omega_0$ |
| **Smorzamento Forte** | $\omega_0 = 10$, $\omega = 8.5\text{ rad/s}$, $\alpha = 1.8$, $F_0 = 2.0$ | Transitorio rapido e campana di risonanza larga e smussata |
| **RK4 vs Eulero** | $\omega = \omega_0 = 10$, $\alpha = 0.15$, $h = 0.08\text{ s}$ | Stabilità di RK4 contro la deriva energetica di Eulero |

---

## 7. Sviluppo & Build

```bash
npm install
npm run dev
npm run typecheck
npm run build
npm run preview
```

L'output statico generato in `dist/` è configurato per il deploy su **Cloudflare Workers (Static Assets)** tramite [`wrangler.jsonc`](wrangler.jsonc) (`npm run build` + `npx wrangler deploy`, con `NODE_VERSION=22`), ed è online su [oscillatore-rk4.giuseppediplacido1.workers.dev](https://oscillatore-rk4.giuseppediplacido1.workers.dev/).
