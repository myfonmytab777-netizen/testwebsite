/* =========================================================
   MYLIST – PERSONAL ORGANIZER (LOGIK APLIKASI)
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Pemalar & Kekunci Local Storage
    const STORAGE_KEY = 'mylist_personal_organizer_v1';
    const THEME_KEY = 'mylist_theme_preference';
    const SEARCH_KEY = 'mylist_search_query';

    // 2. Data Contoh Permulaan (Hanya jika pengguna baharu)
    const DEFAULT_DATA = [
        {
            id: 'cat_protein_1',
            title: 'PROTEIN',
            isOpen: true,
            items: [
                { id: 'item_p_1', text: 'I. Ibu bapa review', completed: false },
                { id: 'item_p_2', text: 'II. Remaja', completed: false },
                { id: 'item_p_3', text: 'III. Dewasa', completed: false },
                { id: 'item_p_4', text: 'IV. Kelebihan produk', completed: false }
            ]
        },
        {
            id: 'cat_idea_2',
            title: 'IDEA VIDEO',
            isOpen: true,
            items: [
                { id: 'item_v_1', text: 'I. Hook negatif', completed: false },
                { id: 'item_v_2', text: 'II. Hook positif', completed: false },
                { id: 'item_v_3', text: 'III. Ayat promosi', completed: false }
            ]
        }
    ];

    // 3. Keadaan Aplikasi (State)
    let categories = [];
    let searchQuery = '';
    let confirmCallback = null;
    let draggedCategoryId = null;

    // 4. Rujukan Elemen DOM
    const categoriesContainer = document.getElementById('categoriesContainer');
    const emptyState = document.getElementById('emptyState');
    const emptyStateTitle = document.getElementById('emptyStateTitle');
    const emptyStateDesc = document.getElementById('emptyStateDesc');
    const emptyAddBtn = document.getElementById('emptyAddBtn');

    const statTotalCategories = document.getElementById('statTotalCategories');
    const statTotalItems = document.getElementById('statTotalItems');
    const statCompletedItems = document.getElementById('statCompletedItems');
    const statPercentage = document.getElementById('statPercentage');

    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const openAddCategoryBtn = document.getElementById('openAddCategoryBtn');
    const deleteAllBtn = document.getElementById('deleteAllBtn');
    const themeToggleBtn = document.getElementById('themeToggleBtn');

    // Modal Kategori
    const categoryModal = document.getElementById('categoryModal');
    const categoryModalTitle = document.getElementById('categoryModalTitle');
    const categoryForm = document.getElementById('categoryForm');
    const editCategoryId = document.getElementById('editCategoryId');
    const categoryNameInput = document.getElementById('categoryNameInput');
    const categoryFormError = document.getElementById('categoryFormError');
    const closeCategoryModalBtn = document.getElementById('closeCategoryModalBtn');
    const cancelCategoryModalBtn = document.getElementById('cancelCategoryModalBtn');

    // Modal Pengesahan
    const confirmModal = document.getElementById('confirmModal');
    const confirmTitle = document.getElementById('confirmTitle');
    const confirmMessage = document.getElementById('confirmMessage');
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    const confirmProceedBtn = document.getElementById('confirmProceedBtn');

    const toastContainer = document.getElementById('toastContainer');

    // =========================================================
    // FUNGSI UTILITI & LOCAL STORAGE
    // =========================================================

    function generateId(prefix = 'id') {
        return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'bg-rose-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm font-medium animate-slide-up pointer-events-auto';
        toast.innerHTML = `
            <i data-lucide="alert-circle" class="w-4 h-4 shrink-0"></i>
            <span>${escapeHtml(message)}</span>
        `;
        toastContainer.appendChild(toast);
        lucide.createIcons({ root: toast });

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(6px)';
            toast.style.transition = 'all 0.25s ease';
            setTimeout(() => toast.remove(), 250);
        }, 2800);
    }

    function loadFromStorage() {
        try {
            const savedSearch = localStorage.getItem(SEARCH_KEY);
            if (typeof savedSearch === 'string') {
                searchQuery = savedSearch;
                searchInput.value = searchQuery;
                if (searchQuery.trim().length > 0) {
                    clearSearchBtn.classList.remove('hidden');
                }
            }

            const rawData = localStorage.getItem(STORAGE_KEY);
            if (rawData === null) {
                categories = JSON.parse(JSON.stringify(DEFAULT_DATA));
                saveToStorage();
            } else {
                const parsed = JSON.parse(rawData);
                if (Array.isArray(parsed)) {
                    categories = parsed;
                } else {
                    throw new Error('Format data tidak sah.');
                }
            }
        } catch (err) {
            console.error('Ralat membaca Local Storage:', err);
            showToast('Ralat memulihkan data. Memuatkan data lalai.');
            categories = JSON.parse(JSON.stringify(DEFAULT_DATA));
        }
    }

    function saveToStorage() {
        try {
            const serialized = JSON.stringify(categories);
            localStorage.setItem(STORAGE_KEY, serialized);
            localStorage.setItem(SEARCH_KEY, searchQuery);
        } catch (err) {
            console.error('Ralat menyimpan ke Local Storage:', err);
            showToast('Gagal menyimpan data ke pelayar!');
        }
    }

    // =========================================================
    // TEMA (DARK MODE / LIGHT MODE)
    // =========================================================

    function initTheme() {
        try {
            const savedTheme = localStorage.getItem(THEME_KEY);
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            const isDark = savedTheme ? savedTheme === 'dark' : prefersDark;
            applyTheme(isDark);
        } catch (e) {
            applyTheme(false);
        }
    }

    function applyTheme(isDark) {
        const root = document.documentElement;
        if (isDark) {
            root.classList.remove('light');
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
            root.classList.add('light');
        }
        try {
            localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
        } catch (e) {
            console.warn('Tidak dapat menyimpan pilihan tema:', e);
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        const isCurrentlyDark = document.documentElement.classList.contains('dark');
        applyTheme(!isCurrentlyDark);
    });

    // =========================================================
    // STATISTIK & RENDERING
    // =========================================================

    function updateStats() {
        const totalCats = categories.length;
        let totalItems = 0;
        let completedItems = 0;

        categories.forEach(cat => {
            if (Array.isArray(cat.items)) {
                totalItems += cat.items.length;
                completedItems += cat.items.filter(item => item.completed).length;
            }
        });

        const percentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

        statTotalCategories.textContent = totalCats;
        statTotalItems.textContent = totalItems;
        statCompletedItems.textContent = completedItems;
        statPercentage.textContent = `(${percentage}%)`;
    }

    function getFilteredCategories() {
        const q = searchQuery.trim().toLowerCase();
        if (!q) {
            return categories.map(cat => ({ category: cat, matchedItems: cat.items }));
        }

        const results = [];
        categories.forEach(cat => {
            const titleMatch = cat.title.toLowerCase().includes(q);
            const matchingItems = cat.items.filter(item => item.text.toLowerCase().includes(q));

            if (titleMatch || matchingItems.length > 0) {
                results.push({
                    category: cat,
                    matchedItems: titleMatch ? cat.items : matchingItems
                });
            }
        });
        return results;
    }

    function renderApp() {
        updateStats();
        const filtered = getFilteredCategories();
        categoriesContainer.innerHTML = '';

        if (filtered.length === 0) {
            emptyState.classList.remove('hidden');
            if (searchQuery.trim().length > 0) {
                emptyStateTitle.textContent = 'Tiada hasil carian ditemui';
                emptyStateDesc.textContent = `Tiada kategori atau item yang sepadan dengan "${searchQuery.trim()}".`;
                emptyAddBtn.classList.add('hidden');
            } else {
                emptyStateTitle.textContent = 'Tiada kategori lagi';
                emptyStateDesc.textContent = 'Mulakan dengan mencipta kategori pertama untuk menyusun senarai peribadi anda.';
                emptyAddBtn.classList.remove('hidden');
            }
            lucide.createIcons();
            return;
        }

        emptyState.classList.add('hidden');
        const isSearching = searchQuery.trim().length > 0;

        filtered.forEach(({ category, matchedItems }) => {
            const totalInCat = category.items.length;
            const completedInCat = category.items.filter(i => i.completed).length;
            const catPercent = totalInCat > 0 ? Math.round((completedInCat / totalInCat) * 100) : 0;
            const isExpanded = isSearching ? true : category.isOpen;

            const card = document.createElement('article');
            card.className = 'category-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden';
            card.dataset.categoryId = category.id;
            card.draggable = !isSearching;

            const itemsHtml = matchedItems.length > 0
                ? matchedItems.map((item) => {
                    const actualIndex = category.items.findIndex(i => i.id === item.id);
                    const isFirst = actualIndex === 0;
                    const isLast = actualIndex === category.items.length - 1;

                    return `
                        <li data-item-id="${item.id}" class="item-row group flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/90 dark:bg-slate-950/50 dark:hover:bg-slate-800/60 border border-transparent hover:border-slate-200/70 dark:hover:border-slate-700/70 transition-colors">
                            <div class="flex items-center gap-3 flex-1 min-w-0">
                                <button 
                                    type="button" 
                                    class="toggle-item-btn w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                                        item.completed
                                            ? 'bg-brand-600 border-brand-600 text-white'
                                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 hover:border-brand-500'
                                    }"
                                    aria-label="${item.completed ? 'Nyah tanda selesai' : 'Tandakan selesai'}"
                                >
                                    ${item.completed ? '<i data-lucide="check" class="w-3.5 h-3.5 stroke-[3]"></i>' : ''}
                                </button>

                                <span class="item-text text-sm leading-snug break-words select-none ${
                                    item.completed
                                        ? 'line-through text-slate-400 dark:text-slate-500'
                                        : 'text-slate-700 dark:text-slate-200'
                                }">${escapeHtml(item.text)}</span>
                            </div>

                            <!-- Tindakan Item: Naik, Turun, Edit, Padam -->
                            <div class="flex items-center gap-0.5 shrink-0 opacity-100 sm:opacity-80 sm:group-hover:opacity-100 transition-opacity">
                                ${!isSearching ? `
                                    <button type="button" class="move-up-btn p-1.5 rounded-lg text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-25 disabled:pointer-events-none" title="Pindah ke atas" ${isFirst ? 'disabled' : ''}>
                                        <i data-lucide="chevron-up" class="w-3.5 h-3.5"></i>
                                    </button>
                                    <button type="button" class="move-down-btn p-1.5 rounded-lg text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-25 disabled:pointer-events-none" title="Pindah ke bawah" ${isLast ? 'disabled' : ''}>
                                        <i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>
                                    </button>
                                ` : ''}
                                <button type="button" class="edit-item-btn p-1.5 rounded-lg text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-white dark:hover:bg-slate-800" title="Edit item">
                                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                                </button>
                                <button type="button" class="delete-item-btn p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-white dark:hover:bg-slate-800" title="Padam item">
                                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                </button>
                            </div>
                        </li>
                    `;
                }).join('')
                : `
                    <li class="text-center py-6 px-4 rounded-xl bg-slate-50/60 dark:bg-slate-950/30 border border-dashed border-slate-200 dark:border-slate-800">
                        <p class="text-xs text-slate-400 dark:text-slate-500">Belum ada item dalam kategori ini. Tambah item di bawah.</p>
                    </li>
                `;

            card.innerHTML = `
                <!-- Header Kad Kategori -->
                <div class="p-4 sm:p-5 pb-3">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            ${!isSearching ? `
                                <span class="drag-handle cursor-grab active:cursor-grabbing p-1 text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400 shrink-0" title="Tarik untuk susun semula kategori">
                                    <i data-lucide="grip-vertical" class="w-4 h-4"></i>
                                </span>
                            ` : ''}

                            <button type="button" class="toggle-collapse-btn p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-brand-950/60 hover:text-brand-600 dark:hover:text-brand-400 shrink-0" title="${isExpanded ? 'Tutup kategori' : 'Buka kategori'}">
                                <i data-lucide="chevron-down" class="w-4 h-4 transition-transform duration-300 ${isExpanded ? 'rotate-0' : '-rotate-90'}"></i>
                            </button>

                            <h2 class="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate" title="${escapeHtml(category.title)}">
                                ${escapeHtml(category.title)}
                            </h2>
                        </div>

                        <!-- Butang Edit & Padam Kategori -->
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" class="edit-category-btn p-2 rounded-xl text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40" title="Edit nama kategori">
                                <i data-lucide="pencil" class="w-4 h-4"></i>
                            </button>
                            <button type="button" class="delete-category-btn p-2 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40" title="Padam kategori">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Progress Bar Kemajuan Kategori -->
                    <div class="mt-3.5 space-y-1.5">
                        <div class="flex items-center justify-between text-xs">
                            <span class="font-medium text-slate-500 dark:text-slate-400">
                                ${completedInCat} daripada ${totalInCat} selesai
                            </span>
                            <span class="font-semibold ${catPercent === 100 && totalInCat > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-600 dark:text-brand-400'}">
                                ${catPercent}%
                            </span>
                        </div>
                        <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div 
                                class="h-full rounded-full transition-all duration-300 ${catPercent === 100 && totalInCat > 0 ? 'bg-emerald-500' : 'bg-gradient-to-r from-brand-500 to-indigo-500'}" 
                                style="width: ${catPercent}%"
                            ></div>
                        </div>
                    </div>
                </div>

                <!-- Badan Kad: Senarai Item & Borang Tambah Item -->
                <div class="accordion-wrapper ${isExpanded ? '' : 'collapsed'}">
                    <div class="accordion-inner">
                        <div class="px-4 sm:px-5 pb-4 sm:pb-5 pt-1 space-y-3 border-t border-slate-100 dark:border-slate-800/80">
                            <ul class="items-list space-y-1.5 pt-2">
                                ${itemsHtml}
                            </ul>

                            <!-- Borang Tambah Item Baharu -->
                            <form class="add-item-form flex items-center gap-2 pt-2">
                                <input 
                                    type="text" 
                                    placeholder="Tambah item baharu..." 
                                    class="new-item-input flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-all"
                                >
                                <button type="submit" class="p-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-sm shadow-brand-600/20 shrink-0" title="Tambah Item">
                                    <i data-lucide="plus" class="w-4 h-4 stroke-[2.5]"></i>
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            `;

            attachCardEvents(card, category);
            categoriesContainer.appendChild(card);
        });

        lucide.createIcons();
    }

    // =========================================================
    // EVENT LISTENER SETIAP KAD KATEGORI & ITEM
    // =========================================================

    function attachCardEvents(card, category) {
        const toggleCollapseBtn = card.querySelector('.toggle-collapse-btn');
        if (toggleCollapseBtn) {
            toggleCollapseBtn.addEventListener('click', () => {
                category.isOpen = !category.isOpen;
                saveToStorage();
                const wrapper = card.querySelector('.accordion-wrapper');
                const icon = toggleCollapseBtn.querySelector('svg');
                if (wrapper) {
                    wrapper.classList.toggle('collapsed', !category.isOpen);
                }
                if (icon) {
                    icon.classList.toggle('-rotate-90', !category.isOpen);
                }
                toggleCollapseBtn.setAttribute('title', category.isOpen ? 'Tutup kategori' : 'Buka kategori');
            });
        }

        const editCatBtn = card.querySelector('.edit-category-btn');
        editCatBtn.addEventListener('click', () => {
            openCategoryModal(category);
        });

        const deleteCatBtn = card.querySelector('.delete-category-btn');
        deleteCatBtn.addEventListener('click', () => {
            const itemCount = category.items.length;
            openConfirmModal({
                title: 'Padam Kategori?',
                message: `Adakah anda pasti mahu memadam kategori "${category.title}"? Semua ${itemCount} item di dalamnya akan turut dipadam.`,
                onConfirm: () => {
                    categories = categories.filter(c => c.id !== category.id);
                    saveToStorage();
                    renderApp();
                }
            });
        });

        const addItemForm = card.querySelector('.add-item-form');
        const newItemInput = card.querySelector('.new-item-input');
        addItemForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = newItemInput.value.trim();
            if (!text) {
                newItemInput.focus();
                newItemInput.classList.add('ring-2', 'ring-rose-500/50');
                setTimeout(() => newItemInput.classList.remove('ring-2', 'ring-rose-500/50'), 800);
                return;
            }

            category.items.push({
                id: generateId('item'),
                text: text,
                completed: false
            });
            category.isOpen = true;
            saveToStorage();
            renderApp();

            const updatedCard = categoriesContainer.querySelector(`[data-category-id="${category.id}"]`);
            if (updatedCard) {
                const nextInput = updatedCard.querySelector('.new-item-input');
                if (nextInput) nextInput.focus();
            }
        });

        const itemsListEl = card.querySelector('.items-list');
        card.querySelectorAll('.item-row').forEach((li) => {
            const itemId = li.dataset.itemId;
            const itemObj = category.items.find(i => i.id === itemId);
            if (!itemObj) return;

            const toggleBtn = li.querySelector('.toggle-item-btn');
            toggleBtn.addEventListener('click', () => {
                itemObj.completed = !itemObj.completed;
                saveToStorage();
                toggleBtn.classList.remove('animate-check-pop');
                void toggleBtn.offsetWidth;
                toggleBtn.classList.add('animate-check-pop');
                renderApp();
            });

            const editItemBtn = li.querySelector('.edit-item-btn');
            editItemBtn.addEventListener('click', () => {
                startInlineEditItem(li, category, itemObj);
            });

            const deleteItemBtn = li.querySelector('.delete-item-btn');
            deleteItemBtn.addEventListener('click', () => {
                category.items = category.items.filter(i => i.id !== itemId);
                saveToStorage();
                renderApp();
            });

            const moveUpBtn = li.querySelector('.move-up-btn');
            if (moveUpBtn) {
                moveUpBtn.addEventListener('click', () => {
                    const idx = category.items.findIndex(i => i.id === itemId);
                    if (idx > 0) {
                        animateItemSwap(itemsListEl, category, idx, idx - 1);
                    }
                });
            }

            const moveDownBtn = li.querySelector('.move-down-btn');
            if (moveDownBtn) {
                moveDownBtn.addEventListener('click', () => {
                    const idx = category.items.findIndex(i => i.id === itemId);
                    if (idx !== -1 && idx < category.items.length - 1) {
                        animateItemSwap(itemsListEl, category, idx, idx + 1);
                    }
                });
            }
        });

        // Drag & Drop Susun Semula Kategori
        card.addEventListener('dragstart', (e) => {
            if (e.target.closest('button') || e.target.closest('input')) {
                e.preventDefault();
                return;
            }
            draggedCategoryId = category.id;
            card.classList.add('opacity-50', 'scale-[0.99]');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', category.id);
        });

        card.addEventListener('dragend', () => {
            draggedCategoryId = null;
            card.classList.remove('opacity-50', 'scale-[0.99]');
            document.querySelectorAll('.category-card').forEach(c => {
                c.classList.remove('ring-2', 'ring-brand-500');
            });
        });

        card.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (draggedCategoryId && draggedCategoryId !== category.id) {
                card.classList.add('ring-2', 'ring-brand-500');
            }
        });

        card.addEventListener('dragleave', () => {
            card.classList.remove('ring-2', 'ring-brand-500');
        });

        card.addEventListener('drop', (e) => {
            e.preventDefault();
            card.classList.remove('ring-2', 'ring-brand-500');
            const sourceId = draggedCategoryId || e.dataTransfer.getData('text/plain');
            if (!sourceId || sourceId === category.id) return;

            const fromIndex = categories.findIndex(c => c.id === sourceId);
            const toIndex = categories.findIndex(c => c.id === category.id);
            if (fromIndex !== -1 && toIndex !== -1) {
                const [movedCat] = categories.splice(fromIndex, 1);
                categories.splice(toIndex, 0, movedCat);
                saveToStorage();
                renderApp();
            }
        });
    }

    // =========================================================
    // EDIT ITEM SECARA SEBARIS (INLINE EDIT)
    // =========================================================

    function startInlineEditItem(li, category, itemObj) {
        const textSpan = li.querySelector('.item-text');
        if (!textSpan) return;

        const currentText = itemObj.text;
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentText;
        input.className = 'flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-brand-500 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/30';

        textSpan.replaceWith(input);
        input.focus();
        input.select();

        let isFinished = false;

        const commitEdit = () => {
            if (isFinished) return;
            isFinished = true;
            const updatedText = input.value.trim();
            if (updatedText.length > 0 && updatedText !== currentText) {
                itemObj.text = updatedText;
                saveToStorage();
            }
            renderApp();
        };

        const cancelEdit = () => {
            if (isFinished) return;
            isFinished = true;
            renderApp();
        };

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                commitEdit();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelEdit();
            }
        });

        input.addEventListener('blur', commitEdit);
    }

    // =========================================================
    // MODAL KATEGORI (TAMBAH & EDIT)
    // =========================================================

    function openCategoryModal(categoryToEdit = null) {
        categoryFormError.classList.add('hidden');
        categoryFormError.textContent = '';

        if (categoryToEdit) {
            categoryModalTitle.textContent = 'Edit Nama Kategori';
            editCategoryId.value = categoryToEdit.id;
            categoryNameInput.value = categoryToEdit.title;
        } else {
            categoryModalTitle.textContent = 'Tambah Kategori Baharu';
            editCategoryId.value = '';
            categoryNameInput.value = '';
        }

        categoryModal.classList.remove('hidden');
        setTimeout(() => categoryNameInput.focus(), 50);
    }

    function closeCategoryModal() {
        categoryModal.classList.add('hidden');
        categoryForm.reset();
        editCategoryId.value = '';
    }

    openAddCategoryBtn.addEventListener('click', () => openCategoryModal(null));
    emptyAddBtn.addEventListener('click', () => openCategoryModal(null));
    closeCategoryModalBtn.addEventListener('click', closeCategoryModal);
    cancelCategoryModalBtn.addEventListener('click', closeCategoryModal);

    categoryModal.addEventListener('click', (e) => {
        if (e.target === categoryModal) closeCategoryModal();
    });

    categoryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = categoryNameInput.value.trim();
        const id = editCategoryId.value;

        if (!name) {
            categoryFormError.textContent = 'Nama kategori tidak boleh kosong.';
            categoryFormError.classList.remove('hidden');
            categoryNameInput.focus();
            return;
        }

        const duplicate = categories.find(
            c => c.title.toLowerCase() === name.toLowerCase() && c.id !== id
        );
        if (duplicate) {
            categoryFormError.textContent = 'Kategori dengan nama ini sudah wujud.';
            categoryFormError.classList.remove('hidden');
            categoryNameInput.focus();
            return;
        }

        if (id) {
            const target = categories.find(c => c.id === id);
            if (target) {
                target.title = name;
            }
        } else {
            categories.push({
                id: generateId('cat'),
                title: name,
                isOpen: true,
                items: []
            });
        }

        saveToStorage();
        renderApp();
        closeCategoryModal();
    });

    // =========================================================
    // MODAL PENGESAHAN & PADAM SEMUA
    // =========================================================

    function openConfirmModal({ title, message, onConfirm }) {
        confirmTitle.textContent = title;
        confirmMessage.textContent = message;
        confirmCallback = onConfirm;
        confirmModal.classList.remove('hidden');
    }

    function closeConfirmModal() {
        confirmModal.classList.add('hidden');
        confirmCallback = null;
    }

    confirmCancelBtn.addEventListener('click', closeConfirmModal);
    confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) closeConfirmModal();
    });

    confirmProceedBtn.addEventListener('click', () => {
        if (typeof confirmCallback === 'function') {
            confirmCallback();
        }
        closeConfirmModal();
    });

    deleteAllBtn.addEventListener('click', () => {
        if (categories.length === 0) {
            showToast('Tiada data untuk dipadam.');
            return;
        }

        openConfirmModal({
            title: 'Padam Semua Data?',
            message: 'Tindakan ini akan memadam SEMUA kategori dan item secara kekal. Adakah anda benar-benar pasti?',
            onConfirm: () => {
                categories = [];
                saveToStorage();
                renderApp();
            }
        });
    });

    // =========================================================
    // FUNGSI CARIAN
    // =========================================================

    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        if (searchQuery.trim().length > 0) {
            clearSearchBtn.classList.remove('hidden');
        } else {
            clearSearchBtn.classList.add('hidden');
        }
        saveToStorage();
        renderApp();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchQuery = '';
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        saveToStorage();
        searchInput.focus();
        renderApp();
    });

    // =========================================================
    // ANIMASI LUNCURAN ITEM (PANAH NAIK & TURUN)
    // =========================================================

    function animateItemSwap(listEl, category, fromIndex, toIndex) {
        const temp = category.items[toIndex];
        category.items[toIndex] = category.items[fromIndex];
        category.items[fromIndex] = temp;
        saveToStorage();

        const liElements = Array.from(listEl.querySelectorAll('li[data-item-id]'));
        const elA = liElements[fromIndex];
        const elB = liElements[toIndex];

        if (!elA || !elB) {
            renderApp();
            return;
        }

        const rectA = elA.getBoundingClientRect();
        const rectB = elB.getBoundingClientRect();
        const deltaY = rectB.top - rectA.top;

        elA.style.zIndex = '10';
        elA.style.position = 'relative';
        elB.style.position = 'relative';
        elA.style.transition = 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease';
        elB.style.transition = 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)';

        elA.style.transform = `translateY(${deltaY}px) scale(1.015)`;
        elA.classList.add('shadow-md', 'border-brand-400', 'dark:border-brand-600');
        elB.style.transform = `translateY(${-deltaY}px)`;

        setTimeout(() => {
            renderApp();
        }, 290);
    }

    window.addEventListener('beforeunload', () => {
        saveToStorage();
    });

    // =========================================================
    // INISIALISASI APLIKASI
    // =========================================================
    initTheme();
    loadFromStorage();
    renderApp();
});
