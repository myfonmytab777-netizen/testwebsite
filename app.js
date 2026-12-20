// ==========================================
// PENGURUSAN STATE & LOCALSTORAGE
// ==========================================
const STORAGE_KEY = 'gajiku_finance_data_v2';

let appState = {
    currentMonthId: null,
    inspectedMonthId: null,
    reportMode: 'month',
    reportScope: null,
    selectedFocusId: null,
    txFilter: 'all',
    showRecentTx: true,
    focusModalMode: 'percent',
    selectedFocusColor: '#10b981',
    months: []
};

// Helper pemformatan mata wang & angka
function formatRM(num) {
    const val = Number(num) || 0;
    const sign = val < 0 ? '-' : '';
    return sign + 'RM' + Math.abs(val).toLocaleString('en-MY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatPct(num) {
    const val = Number(num) || 0;
    return (Math.round(val * 10) / 10) + '%';
}

function uid(prefix = 'id') {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getNowTime() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

function showToast(msg, isError = false) {
    try {
        console[isError ? 'error' : 'log']('[GajiKu]:', msg);
    } catch (e) {}
}

function getSampleData() {
    const today = getTodayISO();
    const m1Id = 'month_jan_2027';
    const m2Id = 'month_dec_2026';
    const m3Id = 'month_nov_2026';
    const m4Id = 'month_oct_2026';

    return {
        currentMonthId: m1Id,
        months: [
            {
                id: m1Id,
                monthName: 'Januari',
                year: 2027,
                salary: 2100,
                focuses: [
                    {
                        id: 'foc_trans_1',
                        name: 'Pengangkutan',
                        mode: 'percent',
                        percent: 25,
                        manualAmount: 525,
                        baseBudget: 525,
                        color: '#10b981',
                        transactions: [
                            { id: 'tx_1', amount: 45, title: 'Minyak motor RON95', date: today, time: '08:30', note: 'Stesen berdekatan' },
                            { id: 'tx_2', amount: 18, title: 'Tol & parkir', date: today, time: '12:15', note: '' }
                        ]
                    },
                    {
                        id: 'foc_food_1',
                        name: 'Makan & Minuman',
                        mode: 'percent',
                        percent: 35,
                        manualAmount: 735,
                        baseBudget: 735,
                        color: '#3b82f6',
                        transactions: [
                            { id: 'tx_3', amount: 22, title: 'Sarapan & makan tengah hari', date: today, time: '13:10', note: 'Nasi campur & kopi' }
                        ]
                    },
                    {
                        id: 'foc_save_1',
                        name: 'Simpanan & Kecemasan',
                        mode: 'percent',
                        percent: 40,
                        manualAmount: 840,
                        baseBudget: 840,
                        color: '#8b5cf6',
                        transactions: []
                    }
                ]
            },
            {
                id: m2Id,
                monthName: 'Disember',
                year: 2026,
                salary: 2100,
                focuses: [
                    {
                        id: 'foc_trans_2',
                        name: 'Pengangkutan',
                        mode: 'percent',
                        percent: 30,
                        manualAmount: 630,
                        baseBudget: 630,
                        color: '#10b981',
                        transactions: [
                            { id: 'tx_4', amount: 120, title: 'Servis minyak hitam', date: '2026-12-05', time: '10:00', note: 'Bengkel biasa' }
                        ]
                    },
                    {
                        id: 'foc_bill_2',
                        name: 'Bil & Keperluan',
                        mode: 'percent',
                        percent: 70,
                        manualAmount: 1470,
                        baseBudget: 1470,
                        color: '#f97316',
                        transactions: [
                            { id: 'tx_5', amount: 95, title: 'Bil elektrik & internet', date: '2026-12-08', time: '16:20', note: '' }
                        ]
                    }
                ]
            },
            {
                id: m3Id,
                monthName: 'November',
                year: 2026,
                salary: 2000,
                focuses: [
                    {
                        id: 'foc_trans_3',
                        name: 'Pengangkutan',
                        mode: 'percent',
                        percent: 25,
                        manualAmount: 500,
                        baseBudget: 500,
                        color: '#10b981',
                        transactions: [
                            { id: 'tx_6', amount: 110, title: 'Minyak & tayar', date: '2026-11-12', time: '09:15', note: '' }
                        ]
                    },
                    {
                        id: 'foc_food_3',
                        name: 'Makan & Minuman',
                        mode: 'percent',
                        percent: 40,
                        manualAmount: 800,
                        baseBudget: 800,
                        color: '#3b82f6',
                        transactions: [
                            { id: 'tx_7', amount: 340, title: 'Barangan dapur bulanan', date: '2026-11-18', time: '17:40', note: 'Pasar raya' }
                        ]
                    },
                    {
                        id: 'foc_save_3',
                        name: 'Simpanan & Kecemasan',
                        mode: 'percent',
                        percent: 35,
                        manualAmount: 700,
                        baseBudget: 700,
                        color: '#8b5cf6',
                        transactions: []
                    }
                ]
            },
            {
                id: m4Id,
                monthName: 'Oktober',
                year: 2026,
                salary: 1950,
                focuses: [
                    {
                        id: 'foc_bill_4',
                        name: 'Bil & Keperluan',
                        mode: 'percent',
                        percent: 50,
                        manualAmount: 975,
                        baseBudget: 975,
                        color: '#f97316',
                        transactions: [
                            { id: 'tx_8', amount: 150, title: 'Bil air, elektrik & fiber', date: '2026-10-10', time: '11:05', note: '' }
                        ]
                    },
                    {
                        id: 'foc_save_4',
                        name: 'Simpanan & Kecemasan',
                        mode: 'percent',
                        percent: 50,
                        manualAmount: 975,
                        baseBudget: 975,
                        color: '#8b5cf6',
                        transactions: []
                    }
                ]
            }
        ]
    };
}

function loadSampleData() {
    const sample = getSampleData();
    appState.months = sample.months;
    appState.currentMonthId = sample.currentMonthId;
    appState.inspectedMonthId = null;
    appState.reportScope = sample.currentMonthId;
    appState.selectedFocusId = null;
    appState.txFilter = 'all';
    appState.showRecentTx = true;
    saveData();
    renderAll();
}

function loadData() {
    try {
        localStorage.removeItem('gajiku_finance_data_v1');

        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.months) && parsed.months.length > 0) {
                appState.months = parsed.months;
                appState.currentMonthId = parsed.currentMonthId || parsed.months[0].id;
                appState.inspectedMonthId = parsed.inspectedMonthId || null;
                appState.reportMode = parsed.reportMode || 'month';
                appState.reportScope = parsed.reportScope || appState.currentMonthId;
                appState.selectedFocusId = parsed.selectedFocusId || null;
                appState.txFilter = parsed.txFilter || 'all';
                appState.showRecentTx = typeof parsed.showRecentTx === 'boolean' ? parsed.showRecentTx : true;
                return;
            }
        }
    } catch (e) {
        console.error('Ralat memuatkan data:', e);
    }
    const sample = getSampleData();
    appState.months = sample.months;
    appState.currentMonthId = sample.currentMonthId;
    appState.inspectedMonthId = null;
    appState.reportMode = 'month';
    appState.reportScope = sample.currentMonthId;
    appState.selectedFocusId = null;
    appState.txFilter = 'all';
    appState.showRecentTx = true;
    saveData();
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            currentMonthId: appState.currentMonthId,
            inspectedMonthId: appState.inspectedMonthId,
            reportMode: appState.reportMode,
            reportScope: appState.reportScope,
            selectedFocusId: appState.selectedFocusId,
            txFilter: appState.txFilter,
            showRecentTx: appState.showRecentTx,
            months: appState.months
        }));
    } catch (e) {
        showToast('Gagal menyimpan ke storan pelayar!', true);
    }
}

// ==========================================
// PENGIRAAN KEWANGAN & LOGIK TERAS
// ==========================================
function getCurrentMonth() {
    if (!Array.isArray(appState.months) || appState.months.length === 0) {
        const sample = getSampleData();
        appState.months = sample.months;
        appState.currentMonthId = sample.currentMonthId;
    }
    let m = appState.months.find(item => item.id === appState.currentMonthId);
    if (!m) {
        m = appState.months[0];
        appState.currentMonthId = m.id;
    }
    return m;
}

function getFocusBudget(focus, salary) {
    const s = Number(salary) || 0;
    if (focus.mode === 'manual') {
        return Number(focus.manualAmount) || 0;
    }
    return ((Number(focus.percent) || 0) / 100) * s;
}

function getFocusBaseBudget(focus, salary) {
    const currentBudget = getFocusBudget(focus, salary);
    if (typeof focus.baseBudget === 'number' && focus.baseBudget > 0) {
        return focus.baseBudget;
    }
    const txs = Array.isArray(focus.transactions) ? focus.transactions : [];
    const addedTotal = txs.reduce((sum, tx) => tx.type === 'add' ? sum + (Number(tx.amount) || 0) : sum, 0);
    const subtractedTotal = txs.reduce((sum, tx) => tx.type === 'subtract' ? sum + (Number(tx.amount) || 0) : sum, 0);
    const estimatedBase = currentBudget - addedTotal + subtractedTotal;
    if (estimatedBase > 0) {
        return estimatedBase;
    }
    return currentBudget > 0 ? currentBudget : 0;
}

function getFocusEquivalentPercent(focus, salary) {
    if (typeof focus.lockedPercent === 'number' && focus.lockedPercent > 0) {
        return focus.lockedPercent;
    }
    const s = Number(salary) || 0;
    if (s <= 0) return 0;
    return (getFocusBudget(focus, s) / s) * 100;
}

function getFocusSpent(focus) {
    if (!Array.isArray(focus.transactions)) return 0;
    return focus.transactions.reduce((sum, tx) => {
        if (tx.type === 'add') return sum;
        return sum + (Number(tx.amount) || 0);
    }, 0);
}

function getFocusRemaining(focus, salary) {
    return getFocusBudget(focus, salary) - getFocusSpent(focus);
}

function getFocusRemainingPercent(focus, salary) {
    const baseBudget = getFocusBaseBudget(focus, salary);
    if (baseBudget <= 0) return 0;
    return (getFocusRemaining(focus, salary) / baseBudget) * 100;
}

function getRemainingColorScheme(remPct, remainingAmount) {
    if (remPct > 100) {
        return {
            badgeText: 'Melebihi Bajet Asal',
            textClass: 'text-emerald-300',
            barClass: 'bg-emerald-400',
            badgeClass: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30'
        };
    }
    if (remainingAmount < 0 || remPct <= 0) {
        return {
            badgeText: remainingAmount < 0 ? 'Lebihan Bajet' : 'Habis',
            textClass: 'text-rose-400',
            barClass: 'bg-rose-500',
            badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
        };
    }
    if (remPct <= 25) {
        return {
            badgeText: 'Hampir Habis',
            textClass: 'text-rose-400',
            barClass: 'bg-rose-500',
            badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
        };
    }
    if (remPct <= 50) {
        return {
            badgeText: 'Sederhana',
            textClass: 'text-amber-400',
            barClass: 'bg-amber-500',
            badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
        };
    }
    return {
        badgeText: 'Sihat',
        textClass: 'text-emerald-400',
        barClass: 'bg-emerald-500',
        badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    };
}

function getMonthTotals(month) {
    const salary = Number(month.salary) || 0;
    const focuses = Array.isArray(month.focuses) ? month.focuses : [];
    let totalAllocated = 0;
    let totalSpent = 0;
    let totalFocusRemaining = 0;

    focuses.forEach(f => {
        totalAllocated += getFocusBudget(f, salary);
        totalSpent += getFocusSpent(f);
        totalFocusRemaining += getFocusRemaining(f, salary);
    });

    const unallocated = salary - totalAllocated;
    const totalRemaining = totalFocusRemaining + Math.max(0, unallocated);

    return {
        salary,
        totalAllocated,
        totalSpent,
        totalFocusRemaining,
        totalRemaining,
        unallocated
    };
}

// ==========================================
// NAVIGASI HALAMAN & MODAL
// ==========================================
function switchPage(pageName) {
    document.querySelectorAll('.page-section').forEach(sec => {
        sec.classList.add('hidden');
    });
    const target = document.getElementById(`page-${pageName}`);
    if (target) {
        target.classList.remove('hidden');
    }

    document.querySelectorAll('.nav-btn').forEach(btn => {
        const isActive = btn.getAttribute('data-nav') === pageName;
        btn.className = isActive
            ? 'nav-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-white bg-zinc-800/80'
            : 'nav-btn w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-zinc-400 hover:text-white hover:bg-zinc-900';
        const icon = btn.querySelector('svg, i');
        if (icon) {
            if (isActive) icon.classList.add('text-emerald-400');
            else icon.classList.remove('text-emerald-400');
        }
    });

    document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
        const isActive = btn.getAttribute('data-nav') === pageName;
        btn.className = isActive
            ? 'mobile-nav-btn flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg text-emerald-400'
            : 'mobile-nav-btn flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg text-zinc-400';
    });

    if (pageName === 'pengurusan') {
        if (appState.selectedFocusId) {
            const m = getCurrentMonth();
            const exists = m.focuses.some(f => f.id === appState.selectedFocusId);
            if (exists) {
                document.getElementById('pengurusan-overview').classList.add('hidden');
                document.getElementById('pengurusan-detail').classList.remove('hidden');
                renderFocusDetail(m, appState.selectedFocusId);
            } else {
                appState.selectedFocusId = null;
                document.getElementById('pengurusan-detail').classList.add('hidden');
                document.getElementById('pengurusan-overview').classList.remove('hidden');
            }
        } else {
            document.getElementById('pengurusan-detail').classList.add('hidden');
            document.getElementById('pengurusan-overview').classList.remove('hidden');
        }
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    lucide.createIcons();
}

function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
    lucide.createIcons();
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
}

function openConfirmModal(title, message, onConfirm) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    const yesBtn = document.getElementById('confirm-yes-btn');
    const newYesBtn = yesBtn.cloneNode(true);
    yesBtn.parentNode.replaceChild(newYesBtn, yesBtn);
    newYesBtn.addEventListener('click', () => {
        closeModal('modal-confirm');
        if (typeof onConfirm === 'function') onConfirm();
    });
    openModal('modal-confirm');
}

// ==========================================
// TINDAKAN GAJI, FOKUS, TRANSAKSI & BULAN
// ==========================================
function openEditSalaryModal() {
    const month = getCurrentMonth();
    document.getElementById('input-edit-salary').value = month.salary;
    openModal('modal-edit-salary');
}

function saveEditedSalary() {
    const val = parseFloat(document.getElementById('input-edit-salary').value);
    if (isNaN(val) || val < 0) {
        showToast('Sila masukkan jumlah gaji yang sah.', true);
        return;
    }
    const month = getCurrentMonth();
    month.salary = val;
    (month.focuses || []).forEach(f => {
        if (f.mode === 'percent') {
            const updatedBase = ((Number(f.percent) || 0) / 100) * val;
            const addedTotal = (f.transactions || []).reduce((s, tx) => tx.type === 'add' ? s + (Number(tx.amount) || 0) : s, 0);
            f.baseBudget = updatedBase;
            f.manualAmount = updatedBase + addedTotal;
        }
    });
    saveData();
    closeModal('modal-edit-salary');
    renderAll();
}

function openFocusModal(focusId = null) {
    const month = getCurrentMonth();
    document.getElementById('edit-focus-id').value = '';
    document.getElementById('input-focus-name').value = '';
    document.getElementById('input-focus-percent').value = '';
    document.getElementById('input-focus-amount').value = '';
    appState.focusModalMode = 'percent';
    appState.selectedFocusColor = '#10b981';

    if (focusId) {
        const f = month.focuses.find(item => item.id === focusId);
        if (f) {
            document.getElementById('modal-focus-title').textContent = 'Edit Fokus Kewangan';
            document.getElementById('edit-focus-id').value = f.id;
            document.getElementById('input-focus-name').value = f.name;
            appState.focusModalMode = f.mode || 'percent';
            appState.selectedFocusColor = f.color || '#10b981';
            if (f.mode === 'manual') {
                document.getElementById('input-focus-amount').value = f.manualAmount || 0;
            } else {
                document.getElementById('input-focus-percent').value = f.percent || 0;
            }
        }
    } else {
        document.getElementById('modal-focus-title').textContent = 'Tambah Fokus Baharu';
    }

    setFocusMode(appState.focusModalMode);
    selectFocusColor(appState.selectedFocusColor);
    syncFocusCalc(appState.focusModalMode);
    openModal('modal-focus');
}

function setFocusMode(mode) {
    appState.focusModalMode = mode;
    const btnPct = document.getElementById('btn-mode-percent');
    const btnMan = document.getElementById('btn-mode-manual');
    const grpPct = document.getElementById('group-focus-percent');
    const grpMan = document.getElementById('group-focus-manual');

    if (mode === 'percent') {
        btnPct.className = 'py-1.5 rounded-lg text-xs font-semibold bg-zinc-800 text-white';
        btnMan.className = 'py-1.5 rounded-lg text-xs font-semibold text-zinc-400';
        grpPct.classList.remove('hidden');
        grpMan.classList.add('hidden');
    } else {
        btnMan.className = 'py-1.5 rounded-lg text-xs font-semibold bg-zinc-800 text-white';
        btnPct.className = 'py-1.5 rounded-lg text-xs font-semibold text-zinc-400';
        grpMan.classList.remove('hidden');
        grpPct.classList.add('hidden');
    }
    syncFocusCalc(mode);
}

function syncFocusCalc(sourceMode) {
    const month = getCurrentMonth();
    const salary = Number(month.salary) || 0;

    if (sourceMode === 'percent') {
        const pct = parseFloat(document.getElementById('input-focus-percent').value) || 0;
        const rm = (pct / 100) * salary;
        document.getElementById('preview-focus-rm').textContent = `Bersamaan: ${formatRM(rm)}`;
        document.getElementById('input-focus-amount').value = rm > 0 ? rm.toFixed(2) : '';
    } else {
        const amt = parseFloat(document.getElementById('input-focus-amount').value) || 0;
        const pct = salary > 0 ? (amt / salary) * 100 : 0;
        document.getElementById('preview-focus-pct').textContent = `Bersamaan: ${formatPct(pct)} daripada gaji`;
        document.getElementById('input-focus-percent').value = pct > 0 ? (Math.round(pct * 10) / 10) : '';
    }
}

function selectFocusColor(color) {
    appState.selectedFocusColor = color;
    document.querySelectorAll('.color-opt').forEach(btn => {
        const c = btn.getAttribute('data-color');
        if (c === color) {
            btn.classList.add('ring-2', 'ring-offset-2', 'ring-offset-card', 'ring-white');
        } else {
            btn.classList.remove('ring-2', 'ring-offset-2', 'ring-offset-card', 'ring-white');
        }
    });
}

function saveFocus() {
    const month = getCurrentMonth();
    const name = document.getElementById('input-focus-name').value.trim();
    const editId = document.getElementById('edit-focus-id').value;
    const mode = appState.focusModalMode;
    const color = appState.selectedFocusColor;
    const pct = parseFloat(document.getElementById('input-focus-percent').value) || 0;
    const amt = parseFloat(document.getElementById('input-focus-amount').value) || 0;

    if (!name) {
        showToast('Sila masukkan nama fokus.', true);
        return;
    }
    if (mode === 'percent' && pct <= 0) {
        showToast('Sila masukkan peratus yang sah.', true);
        return;
    }
    if (mode === 'manual' && amt <= 0) {
        showToast('Sila masukkan jumlah peruntukan yang sah.', true);
        return;
    }

    if (editId) {
        const existing = month.focuses.find(f => f.id === editId);
        if (existing) {
            const nextBudget = mode === 'manual' ? amt : (pct / 100) * month.salary;
            const nextPct = mode === 'percent' ? pct : (month.salary > 0 ? (amt / month.salary) * 100 : 0);
            existing.name = name;
            existing.mode = mode;
            existing.percent = nextPct;
            existing.lockedPercent = nextPct;
            existing.manualAmount = nextBudget;
            existing.baseBudget = nextBudget;
            existing.color = color;
        }
    } else {
        const initBudget = mode === 'manual' ? amt : (pct / 100) * month.salary;
        const initPct = mode === 'percent' ? pct : (month.salary > 0 ? (amt / month.salary) * 100 : 0);
        month.focuses.push({
            id: uid('foc'),
            name,
            mode,
            percent: initPct,
            lockedPercent: initPct,
            manualAmount: initBudget,
            baseBudget: initBudget,
            color: color,
            transactions: []
        });
    }

    saveData();
    closeModal('modal-focus');
    renderAll();
}

function openAdjustFocusModal(type) {
    const month = getCurrentMonth();
    const focus = month.focuses.find(f => f.id === appState.selectedFocusId);
    if (!focus) return;

    const currentRemaining = getFocusRemaining(focus, month.salary);
    const isSubtract = type === 'subtract';

    document.getElementById('capital-adjust-type').value = isSubtract ? 'subtract' : 'add';
    document.getElementById('modal-capital-title').textContent = isSubtract
        ? `Tolak Penggunaan — ${focus.name}`
        : `Tambah Penggunaan — ${focus.name}`;
    document.getElementById('capital-current-budget').textContent = formatRM(currentRemaining);
    document.getElementById('capital-amount-label').textContent = isSubtract
        ? 'Jumlah Tolak (RM)'
        : 'Jumlah Tambah (RM)';
    document.getElementById('input-capital-title').value = '';
    document.getElementById('input-capital-date').value = getTodayISO();
    document.getElementById('input-capital-time').value = getNowTime();
    document.getElementById('input-capital-note').value = '';

    const saveBtn = document.getElementById('btn-save-capital');
    saveBtn.className = isSubtract
        ? 'px-4 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-xs font-bold text-white'
        : 'px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-xs font-bold text-zinc-950';

    document.getElementById('input-capital-amount').value = '';
    previewAdjustedCapital();
    openModal('modal-adjust-focus-capital');
}

function previewAdjustedCapital() {
    const month = getCurrentMonth();
    const focus = month.focuses.find(f => f.id === appState.selectedFocusId);
    if (!focus) return;

    const currentRemaining = getFocusRemaining(focus, month.salary);
    const type = document.getElementById('capital-adjust-type').value;
    const delta = parseFloat(document.getElementById('input-capital-amount').value) || 0;
    const nextRemaining = type === 'subtract'
        ? currentRemaining - delta
        : currentRemaining + delta;

    const previewEl = document.getElementById('preview-capital-result');
    previewEl.textContent = `Anggaran Baki Baharu: ${formatRM(nextRemaining)}`;
    previewEl.className = nextRemaining < 0
        ? 'text-[11px] text-rose-400 pt-0.5'
        : 'text-[11px] text-emerald-400 pt-0.5';
}

function saveAdjustedFocusCapital() {
    const month = getCurrentMonth();
    const focus = month.focuses.find(f => f.id === appState.selectedFocusId);
    if (!focus) return;

    const type = document.getElementById('capital-adjust-type').value;
    const delta = parseFloat(document.getElementById('input-capital-amount').value);
    if (isNaN(delta) || delta <= 0) {
        showToast('Sila masukkan jumlah yang sah.', true);
        return;
    }

    const titleInput = document.getElementById('input-capital-title').value.trim();
    const dateInput = document.getElementById('input-capital-date').value || getTodayISO();
    const timeInput = document.getElementById('input-capital-time').value || getNowTime();
    const noteInput = document.getElementById('input-capital-note').value.trim();

    if (!Array.isArray(focus.transactions)) {
        focus.transactions = [];
    }

    const lockedBase = getFocusBaseBudget(focus, month.salary);
    const lockedPct = getFocusEquivalentPercent(focus, month.salary);
    focus.baseBudget = lockedBase;
    if (lockedPct > 0) {
        focus.lockedPercent = lockedPct;
    }

    if (type === 'subtract') {
        focus.transactions.unshift({
            id: uid('tx'),
            type: 'subtract',
            amount: delta,
            title: titleInput || `Tolak (${focus.name})`,
            date: dateInput,
            time: timeInput,
            note: noteInput
        });
    } else {
        const currentBudget = getFocusBudget(focus, month.salary);
        const nextBudget = currentBudget + delta;
        focus.mode = 'manual';
        focus.manualAmount = nextBudget;

        focus.transactions.unshift({
            id: uid('tx'),
            type: 'add',
            amount: delta,
            title: titleInput || `Tambah Modal (${focus.name})`,
            date: dateInput,
            time: timeInput,
            note: noteInput
        });
    }

    saveData();
    closeModal('modal-adjust-focus-capital');
    renderAll();
}

function deleteFocus(focusId) {
    const month = getCurrentMonth();
    const target = month.focuses.find(f => f.id === focusId);
    if (!target) return;

    openConfirmModal(
        'Padam Fokus',
        `Padam fokus "${target.name}" dan semua rekod transaksinya?`,
        () => {
            month.focuses = month.focuses.filter(f => f.id !== focusId);
            if (appState.selectedFocusId === focusId) {
                appState.selectedFocusId = null;
                closeFocusDetail();
            }
            saveData();
            renderAll();
        }
    );
}

function openFocusDetail(focusId) {
    appState.selectedFocusId = focusId;
    appState.txFilter = 'all';
    document.getElementById('tx-custom-date').value = '';
    document.getElementById('tx-custom-date-wrapper').classList.add('hidden');
    document.getElementById('pengurusan-overview').classList.add('hidden');
    document.getElementById('pengurusan-detail').classList.remove('hidden');
    saveData();
    renderFocusDetail(getCurrentMonth(), focusId);
    lucide.createIcons();
}

function closeFocusDetail() {
    appState.selectedFocusId = null;
    document.getElementById('pengurusan-detail').classList.add('hidden');
    document.getElementById('pengurusan-overview').classList.remove('hidden');
    saveData();
    renderPengurusanOverview(getCurrentMonth());
    lucide.createIcons();
}

function setTxFilter(filterType) {
    appState.txFilter = filterType;
    const dateInput = document.getElementById('tx-custom-date');
    const dateWrapper = document.getElementById('tx-custom-date-wrapper');

    if (filterType === 'custom') {
        dateWrapper.classList.remove('hidden');
        if (!dateInput.value) {
            dateInput.value = getTodayISO();
        }
    } else {
        dateWrapper.classList.add('hidden');
    }

    saveData();
    document.querySelectorAll('.tx-filter-btn').forEach(btn => {
        const active = btn.getAttribute('data-filter') === filterType;
        btn.className = active
            ? 'tx-filter-btn px-2 py-1 rounded-md text-[11px] font-medium bg-zinc-800 text-white border border-zinc-700'
            : 'tx-filter-btn px-2 py-1 rounded-md text-[11px] font-medium bg-card text-zinc-400 border border-borderDark hover:text-white';
    });
    renderFocusDetail(getCurrentMonth(), appState.selectedFocusId);
    lucide.createIcons();
}

function openTransactionModal(txId = null) {
    const month = getCurrentMonth();
    const focus = month.focuses.find(f => f.id === appState.selectedFocusId);
    if (!focus) return;

    document.getElementById('edit-tx-id').value = '';
    document.getElementById('input-tx-amount').value = '';
    document.getElementById('input-tx-title').value = '';
    document.getElementById('input-tx-date').value = getTodayISO();
    document.getElementById('input-tx-time').value = getNowTime();
    document.getElementById('input-tx-note').value = '';
    document.getElementById('tx-overbudget-warning').classList.add('hidden');

    if (txId) {
        const tx = focus.transactions.find(t => t.id === txId);
        if (tx) {
            document.getElementById('modal-tx-title').textContent = 'Edit Rekod Penggunaan';
            document.getElementById('edit-tx-id').value = tx.id;
            document.getElementById('input-tx-amount').value = tx.amount;
            document.getElementById('input-tx-title').value = tx.title;
            document.getElementById('input-tx-date').value = tx.date;
            document.getElementById('input-tx-time').value = tx.time || '12:00';
            document.getElementById('input-tx-note').value = tx.note || '';
        }
    } else {
        document.getElementById('modal-tx-title').textContent = `Tambah Penggunaan — ${focus.name}`;
    }

    checkOverBudgetWarning();
    openModal('modal-transaction');
}

function checkOverBudgetWarning() {
    const month = getCurrentMonth();
    const focus = month.focuses.find(f => f.id === appState.selectedFocusId);
    if (!focus) return;

    const editTxId = document.getElementById('edit-tx-id').value;
    const inputAmt = parseFloat(document.getElementById('input-tx-amount').value) || 0;

    let currentSpent = getFocusSpent(focus);
    if (editTxId) {
        const oldTx = focus.transactions.find(t => t.id === editTxId);
        if (oldTx) currentSpent -= (Number(oldTx.amount) || 0);
    }

    const budget = getFocusBudget(focus, month.salary);
    const warnEl = document.getElementById('tx-overbudget-warning');
    if ((currentSpent + inputAmt) > budget && inputAmt > 0) {
        warnEl.classList.remove('hidden');
    } else {
        warnEl.classList.add('hidden');
    }
}

function saveTransaction() {
    const month = getCurrentMonth();
    const focus = month.focuses.find(f => f.id === appState.selectedFocusId);
    if (!focus) return;

    const editTxId = document.getElementById('edit-tx-id').value;
    const amount = parseFloat(document.getElementById('input-tx-amount').value);
    const title = document.getElementById('input-tx-title').value.trim();
    const date = document.getElementById('input-tx-date').value;
    const time = document.getElementById('input-tx-time').value;
    const note = document.getElementById('input-tx-note').value.trim();

    if (isNaN(amount) || amount <= 0) {
        showToast('Sila masukkan jumlah penggunaan yang sah.', true);
        return;
    }
    if (!title) {
        showToast('Sila masukkan tujuan penggunaan.', true);
        return;
    }
    if (!date) {
        showToast('Sila pilih tarikh.', true);
        return;
    }

    if (!Array.isArray(focus.transactions)) {
        focus.transactions = [];
    }

    if (editTxId) {
        const tx = focus.transactions.find(t => t.id === editTxId);
        if (tx) {
            tx.amount = amount;
            tx.title = title;
            tx.date = date;
            tx.time = time;
            tx.note = note;
        }
    } else {
        focus.transactions.unshift({
            id: uid('tx'),
            type: 'subtract',
            amount,
            title,
            date,
            time,
            note
        });
    }

    saveData();
    closeModal('modal-transaction');
    renderAll();
}

function deleteTransaction(txId) {
    const month = getCurrentMonth();
    const focus = month.focuses.find(f => f.id === appState.selectedFocusId);
    if (!focus) return;

    const tx = focus.transactions.find(t => t.id === txId);
    if (!tx) return;

    openConfirmModal(
        'Padam Rekod Penggunaan',
        `Padam rekod "${tx.title}" (${formatRM(tx.amount)})? Baki fokus akan dikira semula secara automatik.`,
        () => {
            if (tx.type === 'add') {
                const currentBudget = getFocusBudget(focus, month.salary);
                const lockedBase = getFocusBaseBudget(focus, month.salary);
                const revertedBudget = Math.max(lockedBase, currentBudget - (Number(tx.amount) || 0));
                focus.baseBudget = lockedBase;
                focus.mode = 'manual';
                focus.manualAmount = revertedBudget;
            }
            focus.transactions = focus.transactions.filter(t => t.id !== txId);
            saveData();
            renderAll();
        }
    );
}

function openNewMonthModal() {
    const month = getCurrentMonth();
    document.getElementById('new-month-name').value = 'Februari';
    document.getElementById('new-month-year').value = month.year || 2027;
    document.getElementById('new-month-salary').value = month.salary || 2100;
    document.getElementById('copy-prev-focuses').checked = true;
    openModal('modal-new-month');
}

function createNewMonth() {
    const monthName = document.getElementById('new-month-name').value;
    const year = parseInt(document.getElementById('new-month-year').value, 10) || 2027;
    const salary = parseFloat(document.getElementById('new-month-salary').value) || 0;
    const copyFocuses = document.getElementById('copy-prev-focuses').checked;

    const currentMonth = getCurrentMonth();
    const newFocuses = copyFocuses
        ? currentMonth.focuses.map(f => {
            const basePct = getFocusEquivalentPercent(f, currentMonth.salary);
            const copiedBudget = f.mode === 'manual' ? f.manualAmount : (basePct / 100) * salary;
            return {
                id: uid('foc'),
                name: f.name,
                mode: f.mode,
                percent: basePct,
                lockedPercent: basePct,
                manualAmount: copiedBudget,
                baseBudget: copiedBudget,
                color: f.color,
                transactions: []
            };
        })
        : [];

    const newMonth = {
        id: uid('month'),
        monthName,
        year,
        salary,
        focuses: newFocuses
    };

    appState.months.unshift(newMonth);
    appState.currentMonthId = newMonth.id;
    appState.reportScope = newMonth.id;
    appState.selectedFocusId = null;

    saveData();
    closeModal('modal-new-month');
    renderAll();
}

function selectMonth(monthId) {
    if (!monthId) return;
    appState.currentMonthId = monthId;
    appState.reportScope = monthId;
    appState.selectedFocusId = null;
    saveData();
    renderAll();
}

function activateMonthWithoutRedirect(monthId) {
    if (!monthId) return;
    appState.currentMonthId = monthId;
    appState.reportScope = monthId;
    appState.selectedFocusId = null;
    saveData();
    renderAll();
}

function openEditMonthModal(monthId) {
    const target = appState.months.find(m => m.id === monthId);
    if (!target) return;
    document.getElementById('edit-month-id').value = target.id;
    document.getElementById('edit-month-name').value = target.monthName || 'Januari';
    document.getElementById('edit-month-year').value = target.year || 2027;
    document.getElementById('edit-month-salary').value = Number(target.salary) || 0;
    openModal('modal-edit-month');
}

function saveEditedMonth() {
    const monthId = document.getElementById('edit-month-id').value;
    const target = appState.months.find(m => m.id === monthId);
    if (!target) return;

    const monthName = document.getElementById('edit-month-name').value;
    const year = parseInt(document.getElementById('edit-month-year').value, 10) || target.year || 2027;
    const salary = parseFloat(document.getElementById('edit-month-salary').value);

    if (isNaN(salary) || salary < 0) {
        showToast('Sila masukkan jumlah gaji yang sah.', true);
        return;
    }

    target.monthName = monthName;
    target.year = year;
    target.salary = salary;

    saveData();
    closeModal('modal-edit-month');
    renderAll();
}

function deleteMonth(monthId) {
    if (appState.months.length <= 1) {
        showToast('Sekurang-kurangnya satu bulan mesti wujud dalam sistem.', true);
        return;
    }
    const target = appState.months.find(m => m.id === monthId);
    if (!target) return;

    openConfirmModal(
        'Padam Bulan',
        `Adakah anda pasti mahu memadam bulan "${target.monthName} ${target.year}" dan semua rekod fokus serta transaksinya?`,
        () => {
            appState.months = appState.months.filter(m => m.id !== monthId);
            if (appState.currentMonthId === monthId) {
                appState.currentMonthId = appState.months[0].id;
            }
            if (appState.inspectedMonthId === monthId) {
                appState.inspectedMonthId = null;
            }
            if (appState.reportScope === monthId) {
                appState.reportScope = appState.currentMonthId;
            }
            saveData();
            renderAll();
        }
    );
}

function confirmResetAllData() {
    openConfirmModal(
        'Padam Semua Data',
        'Amaran: Ini akan memadam semua bulan, fokus kewangan, dan sejarah transaksi daripada storan pelayar. Teruskan?',
        () => {
            const freshMonth = {
                id: uid('month'),
                monthName: 'Disember',
                year: 2026,
                salary: 0,
                focuses: []
            };
            appState.months = [freshMonth];
            appState.currentMonthId = freshMonth.id;
            appState.inspectedMonthId = null;
            appState.reportScope = freshMonth.id;
            appState.selectedFocusId = null;
            appState.txFilter = 'all';
            appState.showRecentTx = true;
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify({
                    currentMonthId: appState.currentMonthId,
                    inspectedMonthId: appState.inspectedMonthId,
                    reportMode: appState.reportMode,
                    reportScope: appState.reportScope,
                    selectedFocusId: appState.selectedFocusId,
                    txFilter: appState.txFilter,
                    showRecentTx: appState.showRecentTx,
                    months: appState.months
                }));
            } catch (e) {
                showToast('Gagal menyimpan status padam ke storan pelayar!', true);
            }
            renderAll();
        }
    );
}

// ==========================================
// EKSPORT & IMPORT BACKUP JSON
// ==========================================
function exportData() {
    try {
        const payload = {
            app: 'GajiKu',
            exportedAt: new Date().toISOString(),
            data: {
                currentMonthId: appState.currentMonthId,
                inspectedMonthId: appState.inspectedMonthId,
                reportScope: appState.reportScope,
                selectedFocusId: appState.selectedFocusId,
                txFilter: appState.txFilter,
                showRecentTx: appState.showRecentTx,
                months: appState.months
            }
        };
        const jsonStr = JSON.stringify(payload, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateStamp = getTodayISO();
        a.href = url;
        a.download = `backup_gajiku_${dateStamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (e) {
        showToast('Gagal mengeksport fail backup.', true);
    }
}

function triggerFileDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getStandaloneBundleHTML() {
    const cssText = `body {
    background-color: #09090b;
    color: #fafafa;
    font-family: 'Inter', sans-serif;
    overflow-x: hidden;
}

::-webkit-scrollbar {
    width: 5px;
    height: 5px;
}

::-webkit-scrollbar-track {
    background: #09090b;
}

::-webkit-scrollbar-thumb {
    background: #27272a;
    border-radius: 9999px;
}`;

    let appJsSource = '';
    try {
        const inlineScript = Array.from(document.querySelectorAll('script')).find(s => !s.src && s.textContent.includes('STORAGE_KEY'));
        if (inlineScript) {
            appJsSource = inlineScript.textContent.trim();
        }
    } catch (e) {}

    const baseHtml = document.documentElement.outerHTML;
    const bundleHtml = baseHtml
        .replace(/<link\s+rel="stylesheet"\s+href="style\.css"\s*\/?>/i, `<style>\n${cssText}\n</style>`)
        .replace(/<script\s+src="app\.js"\s*><\/script>/i, appJsSource ? `<script>\n${appJsSource}\n</script>` : '<script src="app.js"></script>');

    return '<!DOCTYPE html>\n' + bundleHtml;
}

function downloadAllAppFiles() {
    try {
        const bundledHtml = getStandaloneBundleHTML();
        triggerFileDownload('GajiKu_Lengkap.html', bundledHtml, 'text/html;charset=utf-8');

        const styleCssContent = `body {
    background-color: #09090b;
    color: #fafafa;
    font-family: 'Inter', sans-serif;
    overflow-x: hidden;
}

::-webkit-scrollbar {
    width: 5px;
    height: 5px;
}

::-webkit-scrollbar-track {
    background: #09090b;
}

::-webkit-scrollbar-thumb {
    background: #27272a;
    border-radius: 9999px;
}`;

        setTimeout(() => {
            triggerFileDownload('style.css', styleCssContent, 'text/css;charset=utf-8');
        }, 250);

        const inlineScript = Array.from(document.querySelectorAll('script')).find(s => !s.src && s.textContent.includes('STORAGE_KEY'));
        if (inlineScript) {
            setTimeout(() => {
                triggerFileDownload('app.js', inlineScript.textContent.trim(), 'application/javascript;charset=utf-8');
            }, 500);
        }
    } catch (e) {
        showToast('Gagal memuat turun fail aplikasi.', true);
    }
}

function importData(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parsed = JSON.parse(e.target.result);
            const importedMonths = parsed.data && Array.isArray(parsed.data.months)
                ? parsed.data.months
                : (Array.isArray(parsed.months) ? parsed.months : null);

            if (!importedMonths || importedMonths.length === 0) {
                showToast('Format fail JSON tidak sah atau kosong.', true);
                return;
            }

            appState.months = importedMonths;
            appState.currentMonthId = (parsed.data && parsed.data.currentMonthId) || importedMonths[0].id;
            appState.inspectedMonthId = (parsed.data && parsed.data.inspectedMonthId) || null;
            appState.reportScope = (parsed.data && parsed.data.reportScope) || appState.currentMonthId;
            appState.selectedFocusId = null;
            saveData();
            renderAll();
        } catch (err) {
            showToast('Fail JSON rosak atau tidak dapat dibaca.', true);
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}

// ==========================================
// RENDER ANTARAMUKA (UI)
// ==========================================
function renderAll() {
    const month = getCurrentMonth();
    renderMonthSelectors(month);
    renderDashboard(month);
    renderPengurusanOverview(month);
    if (appState.selectedFocusId) {
        renderFocusDetail(month, appState.selectedFocusId);
    }
    renderMonthsList(month);
    renderSavedMonthsArchive();
    renderReport();
    lucide.createIcons();
}

function renderMonthSelectors(currentMonth) {
    const label = `${currentMonth.monthName} ${currentMonth.year}`;
    const mobileHeaderMonth = document.getElementById('mobile-header-month');
    if (mobileHeaderMonth) mobileHeaderMonth.textContent = label;

    const dashSel = document.getElementById('dashboard-month-selector');
    if (dashSel) {
        dashSel.innerHTML = appState.months.map(m =>
            `<option value="${m.id}" ${m.id === currentMonth.id ? 'selected' : ''}>${m.monthName} ${m.year}</option>`
        ).join('');
    }
}

function renderDashboard(month) {
    const totals = getMonthTotals(month);
    const label = `${month.monthName} ${month.year}`;

    document.getElementById('dash-month-badge').textContent = label;
    document.getElementById('dash-salary-amount').textContent = formatRM(totals.salary);
    document.getElementById('dash-total-allocated').textContent = formatRM(totals.totalAllocated);
    document.getElementById('dash-total-spent').textContent = formatRM(totals.totalSpent);

    const remEl = document.getElementById('dash-total-remaining');
    remEl.textContent = formatRM(totals.totalRemaining);
    remEl.className = `text-xs sm:text-sm font-bold mt-0.5 ${totals.totalRemaining < 0 ? 'text-rose-400' : 'text-emerald-400'}`;

    const focusListEl = document.getElementById('dash-focus-list');
    if (!month.focuses || month.focuses.length === 0) {
        focusListEl.innerHTML = `
            <div class="col-span-full bg-card border border-dashed border-borderDark rounded-xl p-6 text-center space-y-1.5">
                <p class="text-xs font-semibold text-zinc-300">Tiada fokus kewangan lagi untuk bulan ini.</p>
                <p class="text-[11px] text-zinc-500">Klik butang "Tambah Fokus" untuk mula membahagikan gaji anda.</p>
            </div>
        `;
    } else {
        focusListEl.innerHTML = month.focuses.map(f => {
            const budget = getFocusBudget(f, month.salary);
            const spent = getFocusSpent(f);
            const remaining = budget - spent;
            const remPct = getFocusRemainingPercent(f, month.salary);
            const clampedBarPct = Math.max(0, Math.min(100, remPct));
            const allocPct = getFocusEquivalentPercent(f, month.salary);
            const scheme = getRemainingColorScheme(remPct, remaining);
            const txCount = Array.isArray(f.transactions) ? f.transactions.length : 0;

            return `
                <div class="bg-card border border-borderDark hover:border-zinc-700 rounded-xl p-3.5 space-y-2.5 transition">
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${f.color || '#10b981'}"></span>
                            <div class="truncate">
                                <h4 class="text-xs sm:text-sm font-bold text-white truncate">${f.name}</h4>
                                <p class="text-[10px] text-zinc-400">${formatPct(allocPct)} gaji • ${txCount} rekod</p>
                            </div>
                        </div>
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold border shrink-0 ${scheme.badgeClass}">${scheme.badgeText}</span>
                    </div>

                    <div class="flex items-baseline justify-between">
                        <div>
                            <p class="text-[10px] text-zinc-400">Baki Semasa</p>
                            <p class="text-base font-extrabold ${scheme.textClass}">${formatRM(remaining)}</p>
                        </div>
                        <div class="text-right">
                            <p class="text-[10px] text-zinc-400">Bajet: ${formatRM(budget)}</p>
                            <p class="text-[10px] text-zinc-400">Guna: ${formatRM(spent)}</p>
                        </div>
                    </div>

                    <div class="space-y-1">
                        <div class="flex items-center justify-between text-[10px]">
                            <span class="text-zinc-400">Baki peratus</span>
                            <span class="font-bold ${scheme.textClass}">${formatPct(remPct)}</span>
                        </div>
                        <div class="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                            <div class="h-full ${scheme.barClass} transition-all duration-300" style="width: ${clampedBarPct}%"></div>
                        </div>
                    </div>

                    <div class="flex items-center justify-between pt-1.5 border-t border-borderDark/80 gap-1.5">
                        <button type="button" onclick="openFocusDetail('${f.id}'); switchPage('pengurusan')" class="flex-1 py-1.5 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-[11px] font-semibold text-emerald-400 transition text-center">
                            Rekod Duit
                        </button>
                        <button type="button" onclick="openFocusModal('${f.id}')" class="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition" title="Edit Fokus">
                            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" onclick="deleteFocus('${f.id}')" class="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition" title="Padam Fokus">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    const allocPctTotal = totals.salary > 0 ? (totals.totalAllocated / totals.salary) * 100 : 0;
    const clampedAllocBar = Math.max(0, Math.min(100, allocPctTotal));
    document.getElementById('dash-allocation-summary').textContent = `${formatRM(totals.totalAllocated)} / ${formatRM(totals.salary)}`;

    const pctBadge = document.getElementById('dash-allocation-percent');
    pctBadge.textContent = formatPct(allocPctTotal);

    const barEl = document.getElementById('dash-allocation-bar');
    const alertEl = document.getElementById('dash-unallocated-alert');
    const alertMsg = document.getElementById('dash-unallocated-msg');
    const statusText = document.getElementById('dash-allocation-status-text');

    if (totals.salary <= 0) {
        statusText.textContent = 'Tetapkan gaji bulanan untuk memulakan agihan fokus.';
        barEl.className = 'h-full bg-zinc-600 transition-all duration-300';
        alertEl.classList.add('hidden');
    } else if (Math.abs(totals.unallocated) < 0.01) {
        statusText.textContent = '100% gaji telah diagihkan dengan tepat.';
        barEl.className = 'h-full bg-emerald-500 transition-all duration-300';
        pctBadge.className = 'ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
        alertEl.classList.add('hidden');
    } else if (totals.unallocated > 0) {
        statusText.textContent = 'Masih terdapat baki gaji yang belum diagihkan ke mana-mana fokus.';
        barEl.className = 'h-full bg-amber-500 transition-all duration-300';
        pctBadge.className = 'ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20';
        alertEl.classList.remove('hidden');
        alertMsg.textContent = `Baki gaji belum diagihkan: ${formatRM(totals.unallocated)}.`;
    } else {
        statusText.textContent = 'Jumlah peruntukan fokus melebihi gaji bulanan!';
        barEl.className = 'h-full bg-rose-500 transition-all duration-300';
        pctBadge.className = 'ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20';
        alertEl.classList.remove('hidden');
        alertMsg.textContent = `Lebihan peruntukan melebihi gaji: ${formatRM(Math.abs(totals.unallocated))}.`;
    }
    barEl.style.width = `${clampedAllocBar}%`;
}

function toggleRecentTransactions() {
    appState.showRecentTx = !appState.showRecentTx;
    saveData();
    renderPengurusanOverview(getCurrentMonth());
    lucide.createIcons();
}

function renderPengurusanOverview(month) {
    document.getElementById('pengurusan-month-label').textContent = `${month.monthName} ${month.year}`;
    const gridEl = document.getElementById('pengurusan-focus-grid');

    if (!month.focuses || month.focuses.length === 0) {
        gridEl.innerHTML = `
            <div class="col-span-full bg-card border border-dashed border-borderDark rounded-xl p-5 text-center space-y-2">
                <p class="text-xs font-semibold text-zinc-300">Belum ada fokus kewangan untuk bulan ini.</p>
                <button type="button" onclick="switchPage('dashboard'); openFocusModal()" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i> Cipta Fokus di Dashboard
                </button>
            </div>
        `;
    } else {
        gridEl.innerHTML = month.focuses.map(f => {
            const budget = getFocusBudget(f, month.salary);
            const spent = getFocusSpent(f);
            const remaining = budget - spent;
            const remPct = getFocusRemainingPercent(f, month.salary);
            const scheme = getRemainingColorScheme(remPct, remaining);

            return `
                <div onclick="openFocusDetail('${f.id}')" class="bg-card border border-borderDark hover:border-emerald-500/40 rounded-xl p-3.5 cursor-pointer transition space-y-2">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${f.color || '#10b981'}"></span>
                            <h4 class="text-xs sm:text-sm font-bold text-white truncate">${f.name}</h4>
                        </div>
                        <i data-lucide="chevron-right" class="w-4 h-4 text-zinc-500 shrink-0"></i>
                    </div>
                    <div class="flex items-baseline justify-between pt-1">
                        <div>
                            <p class="text-[10px] text-zinc-400">Baki Semasa</p>
                            <p class="text-sm font-extrabold ${scheme.textClass}">${formatRM(remaining)}</p>
                        </div>
                        <div class="text-right">
                            <p class="text-[10px] text-zinc-400">Digunakan</p>
                            <p class="text-xs font-semibold text-zinc-200">${formatRM(spent)}</p>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    const allTx = [];
    (month.focuses || []).forEach(f => {
        (f.transactions || []).forEach(tx => {
            allTx.push({
                ...tx,
                focusId: f.id,
                focusName: f.name,
                focusColor: f.color || '#10b981'
            });
        });
    });

    allTx.sort((a, b) => `${b.date} ${b.time || ''}`.localeCompare(`${a.date} ${a.time || ''}`));
    document.getElementById('all-tx-count').textContent = `${allTx.length} rekod`;

    const toggleBtn = document.getElementById('toggle-recent-tx-btn');
    if (toggleBtn) {
        toggleBtn.textContent = appState.showRecentTx ? 'Tutup' : 'Buka';
    }

    const txContainer = document.getElementById('all-recent-transactions');
    if (!appState.showRecentTx) {
        txContainer.innerHTML = `<div class="bg-card border border-borderDark rounded-xl p-3 text-center text-xs text-zinc-500">Senarai transaksi ditutup. Tekan "Buka" untuk melihat.</div>`;
        return;
    }

    if (allTx.length === 0) {
        txContainer.innerHTML = `<div class="bg-card border border-borderDark rounded-xl p-4 text-center text-xs text-zinc-500">Tiada transaksi direkodkan lagi pada bulan ini.</div>`;
    } else {
        txContainer.innerHTML = allTx.slice(0, 8).map(tx => {
            const isAdd = tx.type === 'add';
            const amountText = isAdd ? `+${formatRM(tx.amount)}` : `-${formatRM(tx.amount)}`;
            const amountClass = isAdd ? 'text-emerald-400' : 'text-rose-400';

            return `
                <div onclick="openFocusDetail('${tx.focusId}')" class="bg-card border border-borderDark hover:border-zinc-700 rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer transition">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-2 h-2 rounded-full shrink-0" style="background-color: ${tx.focusColor}"></span>
                        <div class="min-w-0">
                            <p class="text-xs font-semibold text-white truncate">${tx.title}</p>
                            <p class="text-[10px] text-zinc-400">${tx.focusName} • ${tx.date}${tx.time ? ' • ' + tx.time : ''}</p>
                        </div>
                    </div>
                    <span class="text-xs font-bold ${amountClass} shrink-0">${amountText}</span>
                </div>
            `;
        }).join('');
    }
}

function renderFocusDetail(month, focusId) {
    const focus = month.focuses.find(f => f.id === focusId);
    if (!focus) return;

    const budget = getFocusBudget(focus, month.salary);
    const spent = getFocusSpent(focus);
    const remaining = budget - spent;
    const remPct = getFocusRemainingPercent(focus, month.salary);
    const clampedPct = Math.max(0, Math.min(100, remPct));
    const allocPct = getFocusEquivalentPercent(focus, month.salary);
    const scheme = getRemainingColorScheme(remPct, remaining);

    document.getElementById('detail-focus-dot').style.backgroundColor = focus.color || '#10b981';
    document.getElementById('detail-focus-name').textContent = focus.name;
    document.getElementById('detail-focus-alloc-info').textContent = `Peruntukan: ${formatPct(allocPct)} daripada gaji (${formatRM(budget)})`;

    document.getElementById('detail-budget').textContent = formatRM(budget);
    document.getElementById('detail-spent').textContent = formatRM(spent);

    const remEl = document.getElementById('detail-remaining');
    remEl.textContent = formatRM(remaining);
    remEl.className = `text-xs sm:text-sm font-bold mt-0.5 ${scheme.textClass}`;

    const pctEl = document.getElementById('detail-percent');
    pctEl.textContent = formatPct(remPct);
    pctEl.className = `font-bold ${scheme.textClass}`;

    document.getElementById('detail-status-label').textContent = `Status Baki (${scheme.badgeText})`;
    const barEl = document.getElementById('detail-progress-bar');
    barEl.className = `h-full ${scheme.barClass} transition-all duration-300`;
    barEl.style.width = `${clampedPct}%`;

    const filter = appState.txFilter;
    const dateWrapper = document.getElementById('tx-custom-date-wrapper');
    const customDateEl = document.getElementById('tx-custom-date');
    if (dateWrapper && customDateEl) {
        if (filter === 'custom') {
            dateWrapper.classList.remove('hidden');
            if (!customDateEl.value) customDateEl.value = getTodayISO();
        } else {
            dateWrapper.classList.add('hidden');
        }
    }
    const todayStr = getTodayISO();
    const customDate = customDateEl ? customDateEl.value : '';
    const nowObj = new Date();
    const dayOfWeek = nowObj.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const startOfWeek = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate() + diffToMonday);
    const endOfWeek = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + 6, 23, 59, 59);

    const filteredTx = (focus.transactions || []).filter(tx => {
        if (!tx.date) return true;
        if (filter === 'today') return tx.date === todayStr;
        if (filter === 'week') {
            const parts = tx.date.split('-').map(Number);
            if (parts.length === 3) {
                const txDate = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
                return txDate >= startOfWeek && txDate <= endOfWeek;
            }
            return true;
        }
        if (filter === 'month') {
            return tx.date.slice(0, 7) === todayStr.slice(0, 7);
        }
        if (filter === 'custom') {
            return customDate ? tx.date === customDate : true;
        }
        return true;
    });

    const filteredSum = filteredTx.reduce((s, item) => {
        if (item.type === 'add') return s;
        return s + (Number(item.amount) || 0);
    }, 0);
    document.getElementById('detail-filtered-total').textContent = formatRM(filteredSum);

    const listEl = document.getElementById('detail-transaction-list');
    if (filteredTx.length === 0) {
        listEl.innerHTML = `
            <div class="bg-card border border-dashed border-borderDark rounded-xl p-5 text-center space-y-1">
                <p class="text-xs font-semibold text-zinc-300">Tiada rekod penggunaan untuk tapisan ini.</p>
                <p class="text-[11px] text-zinc-500">Tekan butang "+" untuk menambah modal fokus atau "-" untuk menolak.</p>
            </div>
        `;
    } else {
        listEl.innerHTML = filteredTx.map(tx => {
            const isAdd = tx.type === 'add';
            const badgeLabel = isAdd ? 'Tambah Modal' : 'Tolak / Guna';
            const amountText = isAdd ? `+${formatRM(tx.amount)}` : `-${formatRM(tx.amount)}`;
            const amountClass = isAdd ? 'text-emerald-400' : 'text-rose-400';

            return `
                <div class="bg-card border border-borderDark rounded-xl p-3 flex items-start justify-between gap-3">
                    <div class="min-w-0 space-y-0.5">
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <p class="text-xs sm:text-sm font-bold text-white truncate">${tx.title}</p>
                            <span class="px-1.5 py-0.5 rounded text-[9px] font-semibold border ${isAdd ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' : 'bg-rose-500/10 text-rose-400 border-rose-500/25'}">${badgeLabel}</span>
                        </div>
                        <p class="text-[10px] text-zinc-400">${tx.date}${tx.time ? ' • ' + tx.time : ''}</p>
                        ${tx.note ? `<p class="text-[11px] text-zinc-300 bg-zinc-900/80 border border-borderDark/70 rounded px-2 py-1 mt-1">${tx.note}</p>` : ''}
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <span class="text-xs sm:text-sm font-extrabold ${amountClass}">${amountText}</span>
                        <button type="button" onclick="openTransactionModal('${tx.id}')" class="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition" title="Edit">
                            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" onclick="deleteTransaction('${tx.id}')" class="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition" title="Padam">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function renderMonthsList(currentMonth) {
    const gridEl = document.getElementById('months-list-grid');
    if (!gridEl) return;

    const totals = getMonthTotals(currentMonth);
    const focusCount = Array.isArray(currentMonth.focuses) ? currentMonth.focuses.length : 0;
    const txCount = (currentMonth.focuses || []).reduce(
        (acc, f) => acc + (Array.isArray(f.transactions) ? f.transactions.length : 0),
        0
    );

    gridEl.innerHTML = `
        <div class="bg-card border border-emerald-500/40 rounded-2xl p-4 space-y-3.5">
            <div class="flex items-start justify-between gap-2">
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h3 class="text-sm sm:text-base font-extrabold text-white">${currentMonth.monthName} ${currentMonth.year}</h3>
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">Aktif</span>
                    </div>
                    <p class="text-[11px] text-zinc-400 mt-0.5">${focusCount} fokus • ${txCount} transaksi</p>
                </div>
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="openEditMonthModal('${currentMonth.id}')" class="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-borderDark transition" title="Edit Bulan">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>
                    ${appState.months.length > 1 ? `
                        <button type="button" onclick="deleteMonth('${currentMonth.id}')" class="p-2 rounded-lg bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 border border-borderDark transition" title="Padam Bulan">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    ` : ''}
                </div>
            </div>

            <div class="grid grid-cols-3 gap-2.5 pt-2.5 border-t border-borderDark">
                <div>
                    <p class="text-[10px] text-zinc-400">Gaji</p>
                    <p class="text-xs sm:text-sm font-bold text-white mt-0.5">${formatRM(totals.salary)}</p>
                </div>
                <div>
                    <p class="text-[10px] text-zinc-400">Digunakan</p>
                    <p class="text-xs sm:text-sm font-bold text-rose-400 mt-0.5">${formatRM(totals.totalSpent)}</p>
                </div>
                <div>
                    <p class="text-[10px] text-zinc-400">Baki</p>
                    <p class="text-xs sm:text-sm font-bold ${totals.totalRemaining < 0 ? 'text-rose-400' : 'text-emerald-400'} mt-0.5">${formatRM(totals.totalRemaining)}</p>
                </div>
            </div>

            <button type="button" onclick="switchPage('dashboard')" class="w-full py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-borderDark text-xs font-bold text-zinc-100 transition">
                Buka Dashboard Bulan Ini
            </button>
        </div>
    `;
}

function renderSavedMonthsArchive() {
    const listEl = document.getElementById('saved-months-archive-list');
    const panelEl = document.getElementById('opened-archive-month-panel');
    if (!listEl || !panelEl) return;

    if (!Array.isArray(appState.months) || appState.months.length === 0) {
        listEl.innerHTML = `<div class="p-4 text-center text-xs text-zinc-500">Tiada rekod bulan tersimpan.</div>`;
        panelEl.classList.add('hidden');
        return;
    }

    listEl.innerHTML = appState.months.map(m => {
        const isActive = m.id === appState.currentMonthId;
        const isInspected = m.id === appState.inspectedMonthId;
        return `
            <div class="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-xs sm:text-sm font-semibold text-white truncate">${m.monthName} ${m.year}</span>
                    ${isActive ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">Aktif</span>` : ''}
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" onclick="toggleInspectMonth('${m.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${isInspected ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-borderDark'}">
                        ${isInspected ? 'Tutup' : 'Buka'}
                    </button>
                    ${appState.months.length > 1 ? `
                        <button type="button" onclick="deleteMonth('${m.id}')" class="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 border border-borderDark transition" title="Padam Bulan">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');

    const inspectedMonth = appState.months.find(m => m.id === appState.inspectedMonthId);
    if (!inspectedMonth) {
        panelEl.classList.add('hidden');
        panelEl.innerHTML = '';
        return;
    }

    const totals = getMonthTotals(inspectedMonth);
    const isCurrent = inspectedMonth.id === appState.currentMonthId;
    const focusRows = (inspectedMonth.focuses || []).map(f => {
        const budget = getFocusBudget(f, inspectedMonth.salary);
        const spent = getFocusSpent(f);
        const rem = budget - spent;
        return `
            <div class="bg-zinc-950/80 border border-borderDark rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${f.color || '#10b981'}"></span>
                    <span class="font-semibold text-white truncate">${f.name}</span>
                </div>
                <div class="text-right shrink-0">
                    <span class="font-bold ${rem < 0 ? 'text-rose-400' : 'text-emerald-400'}">Baki ${formatRM(rem)}</span>
                    <span class="text-[10px] text-zinc-400 ml-1.5">/ ${formatRM(budget)}</span>
                </div>
            </div>
        `;
    }).join('');

    panelEl.classList.remove('hidden');
    panelEl.innerHTML = `
        <div class="flex items-center justify-between gap-2">
            <div>
                <h4 class="text-xs sm:text-sm font-extrabold text-white">${inspectedMonth.monthName} ${inspectedMonth.year}</h4>
                <p class="text-[10px] text-zinc-400">Gaji: ${formatRM(totals.salary)} • Digunakan: ${formatRM(totals.totalSpent)} • Baki: ${formatRM(totals.totalRemaining)}</p>
            </div>
            <div class="flex items-center gap-1.5">
                ${!isCurrent ? `
                    <button type="button" onclick="activateMonthWithoutRedirect('${inspectedMonth.id}')" class="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-zinc-950 text-[11px] font-bold transition">
                        Jadikan Aktif
                    </button>
                ` : ''}
                <button type="button" onclick="toggleInspectMonth('${inspectedMonth.id}')" class="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-zinc-300 border border-borderDark text-[11px] font-semibold transition">
                    Tutup
                </button>
            </div>
        </div>
        <div class="space-y-1.5">
            ${focusRows || `<p class="text-[11px] text-zinc-500">Tiada fokus direkodkan pada bulan ini.</p>`}
        </div>
    `;
}

function toggleInspectMonth(monthId) {
    appState.inspectedMonthId = appState.inspectedMonthId === monthId ? null : monthId;
    saveData();
    renderSavedMonthsArchive();
    lucide.createIcons();
}

function setReportMode(mode) {
    appState.reportMode = mode;
    const years = Array.from(new Set((appState.months || []).map(m => String(m.year))));
    if (mode === 'year') {
        const curM = getCurrentMonth();
        const fallbackYear = curM ? String(curM.year) : (years[0] || String(new Date().getFullYear()));
        if (!years.includes(String(appState.reportScope))) {
            appState.reportScope = fallbackYear;
        }
    } else if (mode === 'month') {
        const exists = (appState.months || []).some(m => m.id === appState.reportScope);
        if (!exists) {
            appState.reportScope = getCurrentMonth().id;
        }
    } else {
        appState.reportScope = 'all';
    }
    saveData();
    renderReport();
    lucide.createIcons();
}

function handleReportModeSelect(mode, value) {
    appState.reportMode = mode;
    appState.reportScope = value;
    saveData();
    renderReport();
    lucide.createIcons();
}

function renderReport() {
    const mode = appState.reportMode || 'month';
    const btnAll = document.getElementById('btn-rep-mode-all');
    const btnYear = document.getElementById('btn-rep-mode-year');
    const btnMonth = document.getElementById('btn-rep-mode-month');
    const yearSel = document.getElementById('report-year-selector');
    const monthSel = document.getElementById('report-month-selector');

    const activeCls = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 text-zinc-950 transition';
    const inactiveCls = 'px-3 py-1.5 rounded-lg text-xs font-bold text-zinc-400 hover:text-white transition';

    if (btnAll) btnAll.className = mode === 'all' ? activeCls : inactiveCls;
    if (btnYear) btnYear.className = mode === 'year' ? activeCls : inactiveCls;
    if (btnMonth) btnMonth.className = mode === 'month' ? activeCls : inactiveCls;

    const years = Array.from(new Set((appState.months || []).map(m => String(m.year))));
    if (yearSel) {
        yearSel.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join('');
        yearSel.classList.toggle('hidden', mode !== 'year');
    }
    if (monthSel) {
        monthSel.innerHTML = (appState.months || []).map(m => `<option value="${m.id}">${m.monthName} ${m.year}</option>`).join('');
        monthSel.classList.toggle('hidden', mode !== 'month');
    }

    let scopedMonths = [];
    let subtitleText = '';

    if (mode === 'all') {
        scopedMonths = appState.months || [];
        subtitleText = `Ringkasan semua tahun (${scopedMonths.length} bulan direkodkan)`;
    } else if (mode === 'year') {
        const selectedYear = String(appState.reportScope || years[0] || '');
        if (yearSel) yearSel.value = selectedYear;
        scopedMonths = (appState.months || []).filter(m => String(m.year) === selectedYear);
        subtitleText = `Ringkasan tahun ${selectedYear} (${scopedMonths.length} bulan)`;
    } else {
        const targetMonth = (appState.months || []).find(m => m.id === appState.reportScope) || getCurrentMonth();
        if (monthSel) monthSel.value = targetMonth.id;
        scopedMonths = targetMonth ? [targetMonth] : [];
        subtitleText = targetMonth ? `Ringkasan bulanan — ${targetMonth.monthName} ${targetMonth.year}` : 'Ringkasan bulanan';
    }

    const subEl = document.getElementById('report-subtitle');
    if (subEl) subEl.textContent = subtitleText;

    let totalSalary = 0;
    let totalAllocated = 0;
    let totalSpent = 0;

    const focusMap = new Map();

    scopedMonths.forEach(m => {
        const mTotals = getMonthTotals(m);
        totalSalary += mTotals.salary;
        totalAllocated += mTotals.totalAllocated;
        totalSpent += mTotals.totalSpent;

        (m.focuses || []).forEach(f => {
            const key = (f.name || 'Fokus').trim();
            const budget = getFocusBudget(f, m.salary);
            const baseBudget = getFocusBaseBudget(f, m.salary);
            const spent = getFocusSpent(f);
            const rem = budget - spent;
            const existing = focusMap.get(key) || {
                name: key,
                color: f.color || '#10b981',
                budget: 0,
                baseBudget: 0,
                spent: 0,
                remaining: 0
            };
            existing.budget += budget;
            existing.baseBudget += baseBudget;
            existing.spent += spent;
            existing.remaining += rem;
            if (!existing.color && f.color) existing.color = f.color;
            focusMap.set(key, existing);
        });
    });

    const focusArr = Array.from(focusMap.values());
    const totalFocusRemaining = focusArr.reduce((sum, f) => sum + f.remaining, 0);

    document.getElementById('rep-salary').textContent = formatRM(totalSalary);
    document.getElementById('rep-allocated').textContent = formatRM(totalAllocated);
    document.getElementById('rep-spent').textContent = formatRM(totalSpent);

    const repRemEl = document.getElementById('rep-remaining');
    repRemEl.textContent = formatRM(totalFocusRemaining);
    repRemEl.className = `text-sm sm:text-base font-bold mt-0.5 ${totalFocusRemaining < 0 ? 'text-rose-400' : 'text-emerald-400'}`;

    const highestSpentEl = document.getElementById('rep-highest-spent');
    const highestRemEl = document.getElementById('rep-highest-rem');

    if (focusArr.length === 0) {
        highestSpentEl.textContent = '-';
        highestRemEl.textContent = '-';
    } else {
        const sortedBySpent = [...focusArr].sort((a, b) => b.spent - a.spent);
        const sortedByRem = [...focusArr].sort((a, b) => b.remaining - a.remaining);
        highestSpentEl.textContent = `${sortedBySpent[0].name} (${formatRM(sortedBySpent[0].spent)})`;
        highestRemEl.textContent = `${sortedByRem[0].name} (${formatRM(sortedByRem[0].remaining)})`;
    }

    const barsContainer = document.getElementById('rep-chart-bars');
    const remBarsContainer = document.getElementById('rep-remaining-bars');

    if (focusArr.length === 0) {
        barsContainer.innerHTML = `<p class="text-xs text-zinc-500 text-center py-3">Tiada data fokus untuk dipaparkan.</p>`;
        remBarsContainer.innerHTML = `<p class="text-xs text-zinc-500 text-center py-3">Tiada data baki fokus untuk dipaparkan.</p>`;
        return;
    }

    barsContainer.innerHTML = focusArr.map(f => {
        const baseRef = f.baseBudget > 0 ? f.baseBudget : f.budget;
        const spentPct = baseRef > 0 ? (f.spent / baseRef) * 100 : 0;
        const barWidth = Math.max(0, Math.min(100, spentPct));
        const isOver = f.spent > f.budget && f.budget > 0;

        return `
            <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${f.color}"></span>
                        <span class="font-semibold text-zinc-100 truncate">${f.name}</span>
                    </div>
                    <span class="font-bold ${isOver ? 'text-rose-400' : 'text-zinc-300'} shrink-0 ml-2">
                        ${formatRM(f.spent)} / ${formatRM(f.budget)} (${formatPct(spentPct)})
                    </span>
                </div>
                <div class="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
                    <div class="h-full ${isOver ? 'bg-rose-500' : 'bg-emerald-500'} transition-all duration-300" style="width: ${barWidth}%"></div>
                </div>
            </div>
        `;
    }).join('');

    remBarsContainer.innerHTML = focusArr.map(f => {
        const baseRef = f.baseBudget > 0 ? f.baseBudget : f.budget;
        const remPct = baseRef > 0 ? (f.remaining / baseRef) * 100 : 0;
        const barWidth = Math.max(0, Math.min(100, remPct));
        const scheme = getRemainingColorScheme(remPct, f.remaining);

        return `
            <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${f.color}"></span>
                        <span class="font-semibold text-zinc-100 truncate">${f.name}</span>
                    </div>
                    <span class="font-bold ${scheme.textClass} shrink-0 ml-2">
                        ${formatRM(f.remaining)} / ${formatRM(f.budget)} (${formatPct(remPct)})
                    </span>
                </div>
                <div class="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
                    <div class="h-full ${scheme.barClass} transition-all duration-300" style="width: ${barWidth}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

// ==========================================
// INISIALISASI APLIKASI
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderAll();
    switchPage('dashboard');
    lucide.createIcons();
});
