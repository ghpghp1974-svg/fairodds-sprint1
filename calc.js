/**
 * Калкулатор за fair odds и EV
 *
 * Приема параметри от URL: ?h=...&a=...&oh=...&od=...&oa=...
 * Същите, които app.js подава чрез sendToCalculator().
 *
 * Изчисления:
 *   fair odds → implied probability (1/odds) → нормализация до сума 1
 *   EV = (fair_prob × book_odds − 1) × 100   (в проценти)
 *   EV € = EV% × stake / 100                  (в евро)
 */

const OUTCOMES = ['home', 'draw', 'away'];
const LABELS = { home: 'Домакин', draw: 'Равен', away: 'Гост' };

/**
 * Парсва число от стринг — приема и точка, и запетая.
 * Връща null при невалиден вход или стойност ≤ 0.
 */
function parseNum(val) {
    if (!val) return null;
    const s = String(val).trim().replace(/\s/g, '').replace(',', '.');
    if (!/^\d*\.?\d+$/.test(s)) return null;
    const n = parseFloat(s);
    return Number.isFinite(n) && n > 0 ? n : null;
}

function getParams() {
    const p = new URLSearchParams(window.location.search);
    return {
        home: p.get('h') || '',
        away: p.get('a') || '',
        oh: parseNum(p.get('oh')),
        od: parseNum(p.get('od')),
        oa: parseNum(p.get('oa')),
    };
}

function initFromParams() {
    const params = getParams();

    if (!params.oh && !params.od && !params.oa) {
        document.getElementById('no-params').classList.remove('hidden');
        return;
    }

    document.getElementById('match-title').innerText =
        params.home && params.away ? `${params.home} — ${params.away}` : '—';

    if (params.oh) document.getElementById('fair-home').value = params.oh.toFixed(2);
    if (params.od) document.getElementById('fair-draw').value = params.od.toFixed(2);
    if (params.oa) document.getElementById('fair-away').value = params.oa.toFixed(2);

    calculate();
}

function readFairOdds() {
    return {
        home: parseNum(document.getElementById('fair-home').value),
        draw: parseNum(document.getElementById('fair-draw').value),
        away: parseNum(document.getElementById('fair-away').value),
    };
}

function readBookOdds() {
    return {
        home: parseNum(document.getElementById('book-home').value),
        draw: parseNum(document.getElementById('book-draw').value),
        away: parseNum(document.getElementById('book-away').value),
    };
}

/**
 * Преобразува fair odds в нормализирани вероятности.
 * Fair odds → implied prob (1/odds) → нормализация до сума 1.
 */
function fairToProb(fairOdds) {
    const probs = {};
    let sum = 0;
    OUTCOMES.forEach(o => {
        if (fairOdds[o] && fairOdds[o] > 1) {
            probs[o] = 1 / fairOdds[o];
            sum += probs[o];
        } else {
            probs[o] = null;
        }
    });
    // Нормализация (no-vig) — сумата трябва да е 1
    if (sum > 0) {
        OUTCOMES.forEach(o => {
            if (probs[o] !== null) probs[o] = probs[o] / sum;
        });
    }
    return probs;
}

function calculate() {
    const fair = readFairOdds();
    const book = readBookOdds();
    const stake = parseNum(document.getElementById('stake').value) || 0;

    const hasFair = OUTCOMES.some(o => fair[o] && fair[o] > 1);
    const hasBook = OUTCOMES.some(o => book[o] && book[o] > 1);

    const tbody = document.getElementById('results-body');

    if (!hasFair) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-8 text-center text-slate-400 text-sm">
                    Въведи fair коефициенти, за да започнеш.
                </td>
            </tr>`;
        return;
    }

    const probs = fairToProb(fair);

    tbody.innerHTML = '';
    OUTCOMES.forEach(o => {
        const fairOdd = fair[o];
        const prob = probs[o];
        const bookOdd = book[o];

        let evPct = null;
        let evEur = null;
        if (prob !== null && bookOdd && bookOdd > 1) {
            evPct = (prob * bookOdd - 1) * 100;
            evEur = (prob * bookOdd - 1) * stake;
        }

        const evClass = evPct === null ? 'text-slate-400'
            : evPct > 0 ? 'text-emerald-600 font-semibold'
            : 'text-red-500';

        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition-colors fade-in';
        tr.innerHTML = `
            <td class="px-6 py-4 text-sm font-medium text-slate-900">${LABELS[o]}</td>
            <td class="px-6 py-4 text-center text-sm font-mono text-slate-700">${fairOdd ? fairOdd.toFixed(2) : '—'}</td>
            <td class="px-6 py-4 text-center text-sm font-mono text-slate-700">${prob !== null ? (prob * 100).toFixed(1) + '%' : '—'}</td>
            <td class="px-6 py-4 text-center text-sm font-mono text-slate-700">${bookOdd ? bookOdd.toFixed(2) : '—'}</td>
            <td class="px-6 py-4 text-center text-sm font-mono ${evClass}">${evPct !== null ? (evPct > 0 ? '+' : '') + evPct.toFixed(1) + '%' : '—'}</td>
            <td class="px-6 py-4 text-center text-sm font-mono ${evClass}">${evEur !== null ? (evEur > 0 ? '+' : '') + evEur.toFixed(2) + ' €' : '—'}</td>
        `;
        tbody.appendChild(tr);
    });
}

function resetCalc() {
    ['fair-home', 'fair-draw', 'fair-away', 'book-home', 'book-draw', 'book-away'].forEach(id => {
        document.getElementById(id).value = '';
    });
    document.getElementById('stake').value = '10';
    calculate();
}

document.addEventListener('DOMContentLoaded', () => {
    initFromParams();

    ['fair-home', 'fair-draw', 'fair-away', 'book-home', 'book-draw', 'book-away', 'stake'].forEach(id => {
        document.getElementById(id).addEventListener('input', calculate);
    });
});
