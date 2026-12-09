# FairOdds Sprint 1 — Daily Sheet + Calculator

Standalone HTML/JS инструмент за daily sheet с TipsAudit данни и калкулатор за fair odds и EV.

## Файлове

```
fairodds-sprint1/
├── index.html          ← daily sheet (таблица с мачове)
├── app.js              ← логика за daily sheet (зареждане, филтри, прехвърляне)
├── calc.html           ← калкулатор за fair odds и EV
├── calc.js             ← логика за калкулатора
├── .gitignore
└── README.md
```

## Калкулатор (calc.html)

Приема параметри от URL:
```
calc.html?h=Домакин&a=Гост&oh=2.10&od=3.40&oa=3.60
```

### Изчисления

1. **Fair odds → вероятности**: `P = 1/odds`, нормализирани до сума 1
2. **EV %**: `(fair_prob × book_odds − 1) × 100`
3. **EV €**: `EV% × stake / 100`

### Цветово кодиране

- 🟢 Зелено — положителен EV (потенциална стойност)
- 🔴 Червено — отрицателен EV

## Свързване с daily sheet

В `app.js`:
```javascript
function sendToCalculator(home, away, oh, od, oa) {
    window.location.href = `calc.html?h=${encodeURIComponent(home)}&a=${encodeURIComponent(away)}&oh=${oh}&od=${od}&oa=${oa}`;
}
```

## Деплой

Статични HTML файлове — качи на всякакъв статичен хостинг:
- Vercel (drag-and-drop)
- Netlify (drag-and-drop)
- GitHub Pages

## 18+ Залагайте отговорно

Инструментът не прави залози и не дава инвестиционна препоръка.
