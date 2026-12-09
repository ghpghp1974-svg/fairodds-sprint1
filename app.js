
/**
 * Спринт 1: Автоматичен дневен лист
 * Емулация на сървърна функция и клиентски кеш
 */

// --- Конфигурация и Състояние ---
const CONFIG = {
    CACHE_KEY: 'fairodds:sheet:v1',
    CACHE_TTL_MS: 10 * 60 * 1000, // 10 минути
    API_URL: 'https://tipsaudit.com/api/v1/predictions' // Реален URL, но ще използваме mock
};

let appState = {
    rawData: [],
    filteredData: [],
    lastFetchTime: null,
    isStale: false,
    isLoading: false
};

// --- Mock Data Generator (За да работи демо без реален API ключ/достъп) ---
function generateMockData() {
    const leagues = ['K League 1', 'УЕФА Шампионска лига', 'Серия Б', 'Ecuador LigaPro'];
    const statuses = ['actionable', 'monitor', 'unconfirmed', 'expired', 'none'];
    const data = [];
    
    // Генериране на ~20 записа за демо
    for (let i = 0; i < 20; i++) {
        const homeProb = 0.3 + Math.random() * 0.4;
        const drawProb = 0.2 + Math.random() * 0.1;
        const awayProb = 1 - homeProb - drawProb;
        
        // Нормализация за тест
        const sum = homeProb + drawProb + awayProb;
        
        data.push({
            id: `match_${i}`,
            league: leagues[Math.floor(Math.random() * leagues.length)],
            home: `Отбор А ${i}`,
            away: `Отбор Б ${i}`,
            kickoff_utc: new Date(Date.now() + (Math.random() * 10 * 3600 * 1000)).toISOString(),
            fair_odds: {
                home: parseFloat((1/homeProb).toFixed(2)),
                draw: parseFloat((1/drawProb).toFixed(2)),
                away: parseFloat((1/awayProb).toFixed(2))
            },
            fair_probabilities: {
                home: parseFloat(homeProb.toFixed(4)),
                draw: parseFloat(drawProb.toFixed(4)),
                away: parseFloat(awayProb.toFixed(4))
            },
            status: statuses[Math.floor(Math.random() * statuses.length)],
            fair_read_at: new Date(Date.now() - Math.random() * 300000).toISOString() // Преди до 5 мин
        });
    }
    return {
        generated_at: new Date().toISOString(),
        predictions: data
    };
}

// --- Сървърна Логика (Емулирана) ---
async function fetchFromServer(forceRefresh = false) {
    const now = Date.now();
    
    // 1. Проверка на локалния кеш (емулация на Redis/Vercel KV проверка от страна на клиента за бързина)
    const cached = localStorage.getItem(CONFIG.CACHE_KEY);
    if (!forceRefresh && cached) {
        const parsedCache = JSON.parse(cached);
        if (now - parsedCache.fetchedAt < CONFIG.CACHE_TTL_MS) {
            console.log('Using valid local cache');
            updateUI(parsedCache.payload, parsedCache.fetchedAt, false);
            return;
        }
    }

    // 2. Заявка към "сървъра" (тук емулираме мрежово забавяне и ETag логика)
    setLoading(true);
    
    try {
        // В реална среда: const res = await fetch('/api/sheet');
        // Тук емулираме успешен отговор с нови данни
        await new Promise(r => setTimeout(r, 800)); // Fake network delay
        
        const mockResponse = generateMockData();
        const fetchedAt = Date.now();
        
        // Запис в кеш
        const cacheObj = {
            payload: mockResponse,
            fetchedAt: fetchedAt,
            etag: '"mock-etag-' + fetchedAt + '"'
        };
        localStorage.setItem(CONFIG.CACHE_KEY, JSON.stringify(cacheObj));
        
        updateUI(mockResponse, fetchedAt, false);
    } catch (error) {
        console.error('Fetch error', error);
        // Fallback to stale cache if available
        if (cached) {
            const parsedCache = JSON.parse(cached);
            updateUI(parsedCache.payload, parsedCache.fetchedAt, true);
        } else {
            showError('Не успяхме да заредим данни. Опитайте по-късно.');
        }
    } finally {
        setLoading(false);
    }
}

// --- Клиентска Логика и UI ---

function setLoading(isLoading) {
    appState.isLoading = isLoading;
    const btn = document.getElementById('refresh-btn');
    const icon = btn.querySelector('i');
    if (isLoading) {
        icon.classList.add('fa-spin');
        btn.disabled = true;
        btn.classList.add('opacity-75');
    } else {
        icon.classList.remove('fa-spin');
        btn.disabled = false;
        btn.classList.remove('opacity-75');
    }
}

function formatTimeAgo(dateStrOrTimestamp) {
    const date = typeof dateStrOrTimestamp === 'string' ? new Date(dateStrOrTimestamp) : new Date(dateStrOrTimestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'live';
    if (diffMins < 60) return `преди ${diffMins} м`;
    const diffHours = Math.floor(diffMins / 60);
    return `преди ${diffHours} ч ${diffMins % 60} м`;
}

function formatLocalTime(utcString) {
    const date = new Date(utcString);
    return date.toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' });
}

function getStatusBadge(status) {
    let className = 'badge-unconfirmed';
    let label = status;
    
    switch(status) {
        case 'actionable': className = 'badge-actionable'; break;
        case 'monitor': className = 'badge-monitor'; break;
        case 'expired': className = 'badge-expired'; break;
    }
    
    return `<span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${className}">${label}</span>`;
}

function updateUI(data, fetchedAt, isStale) {
    appState.rawData = data.predictions;
    appState.lastFetchTime = fetchedAt;
    appState.isStale = isStale;
    
    // Update Header Info
    const timeAgo = formatTimeAgo(fetchedAt);
    document.getElementById('last-updated').innerText = `Обновено: ${timeAgo}`;
    document.getElementById('cache-status').innerText = `Cache Valid Until: ${new Date(fetchedAt + CONFIG.CACHE_TTL_MS).toLocaleTimeString()}`;
    
    // Show/Hide Stale Alert
    const alertBox = document.getElementById('alert-container');
    if (isStale) {
        alertBox.classList.remove('hidden');
        document.getElementById('alert-message').innerText = 'Внимание: Данните са остарели (stale), тъй като източникът е недостъпен. Показваме последния успешен кеш.';
    } else {
        alertBox.classList.add('hidden');
    }

    applyFilters();
}

function applyFilters() {
    const searchVal = document.getElementById('search-input').value.toLowerCase();
    const onlyActionable = document.getElementById('filter-actionable').checked;
    const hideExpired = document.getElementById('filter-hide-expired').checked;
    
    appState.filteredData = appState.rawData.filter(match => {
        // Search Filter
        const searchText = `${match.league} ${match.home} ${match.away}`.toLowerCase();
        if (searchVal && !searchText.includes(searchVal)) return false;
        
        // Status Filters
        if (onlyActionable && match.status !== 'actionable') return false;
        if (hideExpired && match.status === 'expired') return false;
        
        return true;
    });
    
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('matches-table-body');
    const emptyState = document.getElementById('empty-state');
    
    tbody.innerHTML = '';
    
    if (appState.filteredData.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    } else {
        emptyState.classList.add('hidden');
    }
    
    appState.filteredData.forEach(match => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 transition-colors fade-in';
        
        tr.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm font-medium text-slate-900">${match.home} - ${match.away}</div>
                <div class="text-xs text-slate-500">${match.league} • ${formatLocalTime(match.kickoff_utc)}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center text-sm text-slate-700 font-mono">
                ${match.fair_odds.home.toFixed(2)} · ${match.fair_odds.draw.toFixed(2)} · ${match.fair_odds.away.toFixed(2)}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center text-sm text-slate-500">
                ${(match.fair_probabilities.home * 100).toFixed(1)}% · ${(match.fair_probabilities.draw * 100).toFixed(1)}% · ${(match.fair_probabilities.away * 100).toFixed(1)}%
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center">
                ${getStatusBadge(match.status)}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-center text-sm text-slate-500">
                ${formatTimeAgo(match.fair_read_at)}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button onclick="sendToCalculator('${match.home}', '${match.away}', ${match.fair_odds.home}, ${match.fair_odds.draw}, ${match.fair_odds.away})" 
                    class="text-emerald-600 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-3 py-1 rounded-md transition-colors">
                    В калкулатора
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function resetFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('filter-actionable').checked = false;
    document.getElementById('filter-hide-expired').checked = true;
    applyFilters();
}

function sendToCalculator(home, away, oh, od, oa) {
    const params = new URLSearchParams({
        h: home,
        a: away,
        oh: String(oh),
        od: String(od),
        oa: String(oa)
    });
    window.location.href = `calc.html?${params.toString()}`;
}

function showError(msg) {
    const tbody = document.getElementById('matches-table-body');
    tbody.innerHTML = `
        <tr>
            <td colspan="6" class="px-6 py-12 text-center text-red-500">
                <i class="fa-solid fa-circle-exclamation text-2xl mb-2"></i>
                <p>${msg}</p>
            </td>
        </tr>
    `;
}

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
    // Initial Load
    fetchFromServer();
    
    // Refresh Button
    document.getElementById('refresh-btn').addEventListener('click', () => {
        fetchFromServer(true);
    });
    
    // Filters
    document.getElementById('search-input').addEventListener('input', applyFilters);
    document.getElementById('filter-actionable').addEventListener('change', applyFilters);
    document.getElementById('filter-hide-expired').addEventListener('change', applyFilters);
});
