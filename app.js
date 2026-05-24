/* ============================================
   CalorieFlow — Application Logic
   Vanilla JS • localStorage persistence
   ============================================ */

(function () {
  'use strict';

  // ---- Constants ----
  const STORAGE_KEYS = {
    meals: 'cf_meals',
    settings: 'cf_settings',
    presets: 'cf_presets',
    water: 'cf_water',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
    waterGoal: 8,
  };

  const DEFAULT_PRESETS = [
    { id: 'p1', name: 'Oatmeal', emoji: '🥣', calories: 300, protein: 10, carbs: 50, fat: 6, category: 'breakfast' },
    { id: 'p2', name: 'Grilled Chicken', emoji: '🍗', calories: 350, protein: 40, carbs: 0, fat: 8, category: 'lunch' },
    { id: 'p3', name: 'Banana', emoji: '🍌', calories: 105, protein: 1, carbs: 27, fat: 0, category: 'snack' },
    { id: 'p4', name: 'Salmon & Rice', emoji: '🍣', calories: 550, protein: 38, carbs: 45, fat: 18, category: 'dinner' },
    { id: 'p5', name: 'Greek Yogurt', emoji: '🥛', calories: 130, protein: 15, carbs: 8, fat: 4, category: 'snack' },
    { id: 'p6', name: 'Eggs & Toast', emoji: '🍳', calories: 320, protein: 18, carbs: 28, fat: 14, category: 'breakfast' },
  ];

  const CATEGORY_EMOJIS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍿',
  };

  const CATEGORY_LABELS = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snacks',
  };

  // ---- Utility ----
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function formatDateLong(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  function getDayName(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  }

  function daysBetween(d1, d2) {
    const date1 = new Date(d1 + 'T00:00:00');
    const date2 = new Date(d2 + 'T00:00:00');
    return Math.round((date2 - date1) / (1000 * 60 * 60 * 24));
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning ☀️';
    if (h < 17) return 'Good Afternoon 🌤️';
    return 'Good Evening 🌙';
  }

  function dateShift(dateStr, days) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  // ---- Storage ----
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // ---- State ----
  let meals = load(STORAGE_KEYS.meals, []);
  let settings = { ...DEFAULT_SETTINGS, ...load(STORAGE_KEYS.settings, {}) };
  let presets = load(STORAGE_KEYS.presets, DEFAULT_PRESETS);
  let waterLog = load(STORAGE_KEYS.water, {}); // { "2025-05-24": 3 }

  let currentView = 'dashboard';
  let logDate = todayStr();
  let editingMealId = null;

  // ---- DOM References ----
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // Navigation
  const navLinks = $$('.nav-link');
  const views = $$('.view');

  // Dashboard
  const greetingEl = $('#greeting');
  const dateDisplayEl = $('#date-display');
  const caloriesConsumedEl = $('#calories-consumed');
  const caloriesGoalDisplayEl = $('#calories-goal-display');
  const caloriesRemainingEl = $('#calories-remaining');
  const progressRingFill = $('#progress-ring-fill');
  const proteinRing = $('#protein-ring');
  const carbsRing = $('#carbs-ring');
  const fatRing = $('#fat-ring');
  const proteinValue = $('#protein-value');
  const carbsValue = $('#carbs-value');
  const fatValue = $('#fat-value');
  const proteinGoalDisplay = $('#protein-goal-display');
  const carbsGoalDisplay = $('#carbs-goal-display');
  const fatGoalDisplay = $('#fat-goal-display');
  const mealsCountEl = $('#meals-count');
  const waterCountEl = $('#water-count');
  const avgCaloriesEl = $('#avg-calories');
  const recentMealsList = $('#recent-meals-list');
  const weeklyChart = $('#weekly-chart');
  const streakCount = $('#streak-count');
  const addMealBtn = $('#add-meal-btn');
  const addWaterBtn = $('#add-water-btn');
  const viewAllMeals = $('#view-all-meals');

  // Food Log
  const mealCategories = $('#meal-categories');
  const logDateDisplay = $('#log-date-display');
  const logDatePicker = $('#log-date-picker');
  const logPrevDay = $('#log-prev-day');
  const logNextDay = $('#log-next-day');

  // History
  const heatmapContainer = $('#heatmap-container');
  const historyList = $('#history-list');

  // Settings
  const settingCalorieGoal = $('#setting-calorie-goal');
  const settingProteinGoal = $('#setting-protein-goal');
  const settingCarbsGoal = $('#setting-carbs-goal');
  const settingFatGoal = $('#setting-fat-goal');
  const settingWaterGoal = $('#setting-water-goal');
  const saveSettingsBtn = $('#save-settings-btn');
  const presetsList = $('#presets-list');
  const addPresetBtn = $('#add-preset-btn');
  const exportDataBtn = $('#export-data-btn');
  const importDataInput = $('#import-data-input');
  const clearDataBtn = $('#clear-data-btn');

  // Meal Modal
  const mealModal = $('#meal-modal');
  const modalTitle = $('#modal-title');
  const mealForm = $('#meal-form');
  const modalPresets = $('#modal-presets');
  const mealNameInput = $('#meal-name');
  const mealCaloriesInput = $('#meal-calories');
  const mealCategoryInput = $('#meal-category');
  const mealProteinInput = $('#meal-protein');
  const mealCarbsInput = $('#meal-carbs');
  const mealFatInput = $('#meal-fat');
  const mealNotesInput = $('#meal-notes');
  const modalClose = $('#modal-close');
  const modalCancel = $('#modal-cancel');
  const modalSave = $('#modal-save');

  // Preset Modal
  const presetModal = $('#preset-modal');
  const presetForm = $('#preset-form');
  const presetModalClose = $('#preset-modal-close');
  const presetCancel = $('#preset-cancel');

  // Confirm Modal
  const confirmModal = $('#confirm-modal');
  const confirmTitle = $('#confirm-title');
  const confirmMessage = $('#confirm-message');
  const confirmCancelBtn = $('#confirm-cancel');
  const confirmOkBtn = $('#confirm-ok');

  // Mobile
  const mobileMenuBtn = $('#mobile-menu-btn');
  const mobileAddBtn = $('#mobile-add-btn');
  const sidebar = $('#sidebar');

  // Toast
  const toastContainer = $('#toast-container');

  // ---- Toast Notifications ----
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      toast.addEventListener('animationend', () => toast.remove());
    }, 2800);
  }

  // ---- Confirm Dialog ----
  let confirmResolve = null;

  function showConfirm(title, message) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmModal.classList.add('open');

    return new Promise((resolve) => {
      confirmResolve = resolve;
    });
  }

  confirmCancelBtn.addEventListener('click', () => {
    confirmModal.classList.remove('open');
    if (confirmResolve) confirmResolve(false);
  });

  confirmOkBtn.addEventListener('click', () => {
    confirmModal.classList.remove('open');
    if (confirmResolve) confirmResolve(true);
  });

  // ---- Navigation ----
  function switchView(viewName) {
    currentView = viewName;
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.view === viewName);
    });
    views.forEach((v) => {
      v.classList.toggle('active', v.id === `view-${viewName}`);
    });

    // Close mobile sidebar
    sidebar.classList.remove('open');
    mobileMenuBtn.classList.remove('open');
    const overlay = document.querySelector('.sidebar-overlay');
    if (overlay) overlay.classList.remove('open');

    // Refresh view
    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'food-log') renderFoodLog();
    if (viewName === 'history') renderHistory();
    if (viewName === 'settings') renderSettings();
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => switchView(link.dataset.view));
  });

  viewAllMeals.addEventListener('click', () => {
    logDate = todayStr();
    switchView('food-log');
  });

  // Mobile
  const sidebarOverlay = document.createElement('div');
  sidebarOverlay.className = 'sidebar-overlay';
  document.body.appendChild(sidebarOverlay);

  mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    mobileMenuBtn.classList.toggle('open');
    sidebarOverlay.classList.toggle('open');
  });

  sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    mobileMenuBtn.classList.remove('open');
    sidebarOverlay.classList.remove('open');
  });

  // ---- Meal Modal ----
  function openMealModal(category, mealData) {
    editingMealId = mealData ? mealData.id : null;
    modalTitle.textContent = mealData ? 'Edit Meal' : 'Add Meal';
    modalSave.innerHTML = mealData
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:18px;height:18px"><polyline points="20 6 9 17 4 12"/></svg> Update Meal'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:18px;height:18px"><polyline points="20 6 9 17 4 12"/></svg> Save Meal';

    mealNameInput.value = mealData ? mealData.name : '';
    mealCaloriesInput.value = mealData ? mealData.calories : '';
    mealCategoryInput.value = category || (mealData ? mealData.category : 'breakfast');
    mealProteinInput.value = mealData ? mealData.protein || '' : '';
    mealCarbsInput.value = mealData ? mealData.carbs || '' : '';
    mealFatInput.value = mealData ? mealData.fat || '' : '';
    mealNotesInput.value = mealData ? mealData.notes || '' : '';

    renderModalPresets();
    mealModal.classList.add('open');
    mealNameInput.focus();
  }

  function closeMealModal() {
    mealModal.classList.remove('open');
    mealForm.reset();
    editingMealId = null;
    // Clear error states
    $$('.form-input.error').forEach((el) => el.classList.remove('error'));
  }

  addMealBtn.addEventListener('click', () => openMealModal());
  mobileAddBtn.addEventListener('click', () => openMealModal());
  modalClose.addEventListener('click', closeMealModal);
  modalCancel.addEventListener('click', closeMealModal);

  mealModal.addEventListener('click', (e) => {
    if (e.target === mealModal) closeMealModal();
  });

  // Modal presets
  function renderModalPresets() {
    modalPresets.innerHTML = '';
    presets.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'modal-preset-btn';
      btn.innerHTML = `<span>${p.emoji || '🍽️'}</span> ${p.name}`;
      btn.addEventListener('click', () => {
        mealNameInput.value = p.name;
        mealCaloriesInput.value = p.calories;
        mealCategoryInput.value = p.category;
        mealProteinInput.value = p.protein || '';
        mealCarbsInput.value = p.carbs || '';
        mealFatInput.value = p.fat || '';
      });
      modalPresets.appendChild(btn);
    });
  }

  // Save meal
  mealForm.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    // Validate
    if (!mealNameInput.value.trim()) {
      mealNameInput.classList.add('error');
      valid = false;
    } else {
      mealNameInput.classList.remove('error');
    }

    if (!mealCaloriesInput.value || Number(mealCaloriesInput.value) < 0) {
      mealCaloriesInput.classList.add('error');
      valid = false;
    } else {
      mealCaloriesInput.classList.remove('error');
    }

    if (!valid) return;

    const mealData = {
      id: editingMealId || uid(),
      name: mealNameInput.value.trim(),
      calories: Number(mealCaloriesInput.value) || 0,
      category: mealCategoryInput.value,
      protein: Number(mealProteinInput.value) || 0,
      carbs: Number(mealCarbsInput.value) || 0,
      fat: Number(mealFatInput.value) || 0,
      notes: mealNotesInput.value.trim(),
      date: logDate,
      timestamp: editingMealId
        ? meals.find((m) => m.id === editingMealId)?.timestamp || Date.now()
        : Date.now(),
    };

    if (editingMealId) {
      const idx = meals.findIndex((m) => m.id === editingMealId);
      if (idx !== -1) meals[idx] = mealData;
      showToast('Meal updated successfully!');
    } else {
      meals.push(mealData);
      showToast(`${mealData.name} added — ${mealData.calories} kcal`);
    }

    save(STORAGE_KEYS.meals, meals);
    closeMealModal();
    renderAll();
  });

  // ---- Delete Meal ----
  function deleteMeal(id) {
    meals = meals.filter((m) => m.id !== id);
    save(STORAGE_KEYS.meals, meals);
    showToast('Meal removed', 'info');
    renderAll();
  }

  // ---- Water ----
  addWaterBtn.addEventListener('click', () => {
    const today = todayStr();
    waterLog[today] = (waterLog[today] || 0) + 1;
    save(STORAGE_KEYS.water, waterLog);
    renderDashboard();
    showToast('💧 Water logged!', 'info');
  });

  // ---- Dashboard Rendering ----
  function getMealsForDate(dateStr) {
    return meals.filter((m) => m.date === dateStr);
  }

  function getTotalsForDate(dateStr) {
    const dayMeals = getMealsForDate(dateStr);
    return {
      calories: dayMeals.reduce((s, m) => s + m.calories, 0),
      protein: dayMeals.reduce((s, m) => s + (m.protein || 0), 0),
      carbs: dayMeals.reduce((s, m) => s + (m.carbs || 0), 0),
      fat: dayMeals.reduce((s, m) => s + (m.fat || 0), 0),
      count: dayMeals.length,
    };
  }

  function animateNumber(el, target, duration = 800) {
    const start = parseInt(el.textContent) || 0;
    if (start === target) return;
    const diff = target - start;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + diff * eased);
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  function setRingProgress(el, fraction) {
    const circumference = parseFloat(el.getAttribute('r')) * 2 * Math.PI;
    const offset = circumference * (1 - Math.min(fraction, 1));
    el.style.strokeDasharray = circumference;
    el.style.strokeDashoffset = offset;
  }

  function renderDashboard() {
    const today = todayStr();
    const totals = getTotalsForDate(today);

    // Greeting
    greetingEl.textContent = getGreeting();
    dateDisplayEl.textContent = formatDateLong(today);

    // Progress ring
    const fraction = settings.calorieGoal > 0 ? totals.calories / settings.calorieGoal : 0;
    setRingProgress(progressRingFill, fraction);

    animateNumber(caloriesConsumedEl, totals.calories);
    caloriesGoalDisplayEl.textContent = settings.calorieGoal;
    const remaining = Math.max(0, settings.calorieGoal - totals.calories);
    animateNumber(caloriesRemainingEl, remaining);

    if (totals.calories > settings.calorieGoal) {
      caloriesRemainingEl.style.color = 'var(--accent-danger)';
      caloriesRemainingEl.parentElement.querySelector('.meta-label').textContent = 'Over by';
      animateNumber(caloriesRemainingEl, totals.calories - settings.calorieGoal);
    } else {
      caloriesRemainingEl.style.color = '';
      caloriesRemainingEl.parentElement.querySelector('.meta-label').textContent = 'Remaining';
    }

    // Macros
    setRingProgress(proteinRing, settings.proteinGoal > 0 ? totals.protein / settings.proteinGoal : 0);
    setRingProgress(carbsRing, settings.carbsGoal > 0 ? totals.carbs / settings.carbsGoal : 0);
    setRingProgress(fatRing, settings.fatGoal > 0 ? totals.fat / settings.fatGoal : 0);
    proteinValue.textContent = `${totals.protein}g`;
    carbsValue.textContent = `${totals.carbs}g`;
    fatValue.textContent = `${totals.fat}g`;
    proteinGoalDisplay.textContent = `/ ${settings.proteinGoal}g`;
    carbsGoalDisplay.textContent = `/ ${settings.carbsGoal}g`;
    fatGoalDisplay.textContent = `/ ${settings.fatGoal}g`;

    // Quick stats
    animateNumber(mealsCountEl, totals.count);
    waterCountEl.textContent = `${waterLog[today] || 0} / ${settings.waterGoal}`;

    // 7-day avg
    let totalCals = 0;
    let days = 0;
    for (let i = 0; i < 7; i++) {
      const d = dateShift(today, -i);
      const dayTotals = getTotalsForDate(d);
      if (dayTotals.count > 0) {
        totalCals += dayTotals.calories;
        days++;
      }
    }
    animateNumber(avgCaloriesEl, days > 0 ? Math.round(totalCals / days) : 0);

    // Streak
    renderStreak();

    // Recent meals
    renderRecentMeals(today);

    // Weekly chart
    renderWeeklyChart(today);
  }

  function renderStreak() {
    let streak = 0;
    let d = todayStr();
    // Check today
    if (getMealsForDate(d).length > 0) {
      streak = 1;
      d = dateShift(d, -1);
      while (getMealsForDate(d).length > 0) {
        streak++;
        d = dateShift(d, -1);
      }
    }
    streakCount.textContent = streak;
  }

  function createMealEntryHTML(meal) {
    const emoji = CATEGORY_EMOJIS[meal.category] || '🍽️';
    const time = new Date(meal.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const macros = [];
    if (meal.protein) macros.push(`P: ${meal.protein}g`);
    if (meal.carbs) macros.push(`C: ${meal.carbs}g`);
    if (meal.fat) macros.push(`F: ${meal.fat}g`);
    const macroStr = macros.length > 0 ? ` • ${macros.join(' · ')}` : '';

    const div = document.createElement('div');
    div.className = 'meal-entry';
    div.innerHTML = `
      <div class="meal-entry-emoji">${emoji}</div>
      <div class="meal-entry-info">
        <div class="meal-entry-name">${escapeHTML(meal.name)}</div>
        <div class="meal-entry-meta">${time}${macroStr}${meal.notes ? ' • ' + escapeHTML(meal.notes) : ''}</div>
      </div>
      <div class="meal-entry-calories">${meal.calories} kcal</div>
      <div class="meal-entry-actions">
        <button class="meal-delete-btn" data-id="${meal.id}" aria-label="Edit meal" title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="meal-delete-btn" data-delete-id="${meal.id}" aria-label="Delete meal" title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    `;

    // Edit
    div.querySelector('[data-id]').addEventListener('click', () => {
      logDate = meal.date;
      openMealModal(meal.category, meal);
    });

    // Delete
    div.querySelector('[data-delete-id]').addEventListener('click', () => {
      deleteMeal(meal.id);
    });

    return div;
  }

  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderRecentMeals(date) {
    const dayMeals = getMealsForDate(date).sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);
    recentMealsList.innerHTML = '';

    if (dayMeals.length === 0) {
      recentMealsList.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>
          </svg>
          <p>No meals logged yet today</p>
          <span>Tap "Add Meal" to get started!</span>
        </div>`;
      return;
    }

    dayMeals.forEach((meal) => {
      recentMealsList.appendChild(createMealEntryHTML(meal));
    });
  }

  function renderWeeklyChart(today) {
    weeklyChart.innerHTML = '';
    const days = [];
    for (let i = 6; i >= 0; i--) {
      days.push(dateShift(today, -i));
    }

    const maxCal = Math.max(settings.calorieGoal, ...days.map((d) => getTotalsForDate(d).calories), 100);

    days.forEach((d) => {
      const totals = getTotalsForDate(d);
      const heightPct = maxCal > 0 ? (totals.calories / maxCal) * 100 : 0;
      const isToday = d === today;
      const isOver = totals.calories > settings.calorieGoal;

      const wrap = document.createElement('div');
      wrap.className = 'chart-bar-wrap' + (isToday ? ' today' : '');
      wrap.innerHTML = `
        <div class="chart-bar-value">${totals.calories > 0 ? totals.calories : ''}</div>
        <div class="chart-bar-track">
          <div class="chart-bar ${isOver ? 'over' : ''}" style="height: 0%"></div>
        </div>
        <div class="chart-bar-label">${getDayName(d)}</div>
      `;
      weeklyChart.appendChild(wrap);

      // Animate bars
      requestAnimationFrame(() => {
        setTimeout(() => {
          wrap.querySelector('.chart-bar').style.height = `${Math.max(heightPct, 2)}%`;
        }, 100);
      });
    });
  }

  // ---- Food Log Rendering ----
  function renderFoodLog() {
    logDatePicker.value = logDate;
    const isToday = logDate === todayStr();
    logDateDisplay.textContent = isToday ? 'All meals for today' : formatDateLong(logDate);

    mealCategories.innerHTML = '';
    const categories = ['breakfast', 'lunch', 'dinner', 'snack'];

    categories.forEach((cat) => {
      const catMeals = getMealsForDate(logDate).filter((m) => m.category === cat);
      const catCals = catMeals.reduce((s, m) => s + m.calories, 0);

      const card = document.createElement('div');
      card.className = 'meal-category-card';
      card.innerHTML = `
        <div class="meal-category-header">
          <div class="meal-category-title">
            <span class="emoji">${CATEGORY_EMOJIS[cat]}</span>
            ${CATEGORY_LABELS[cat]}
          </div>
          <div class="meal-category-kcal"><strong>${catCals}</strong> kcal</div>
        </div>
        <div class="meal-category-body" id="cat-body-${cat}"></div>
      `;

      const body = card.querySelector('.meal-category-body');

      if (catMeals.length === 0) {
        body.innerHTML = `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span>No ${CATEGORY_LABELS[cat].toLowerCase()} logged</span>
          </div>`;
      } else {
        catMeals
          .sort((a, b) => a.timestamp - b.timestamp)
          .forEach((meal) => {
            body.appendChild(createMealEntryHTML(meal));
          });
      }

      // Add button
      const addBtn = document.createElement('button');
      addBtn.className = 'category-add-btn';
      addBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Add ${CATEGORY_LABELS[cat]}
      `;
      addBtn.addEventListener('click', () => openMealModal(cat));
      body.appendChild(addBtn);

      mealCategories.appendChild(card);
    });
  }

  logDatePicker.addEventListener('change', () => {
    logDate = logDatePicker.value;
    renderFoodLog();
  });

  logPrevDay.addEventListener('click', () => {
    logDate = dateShift(logDate, -1);
    renderFoodLog();
  });

  logNextDay.addEventListener('click', () => {
    logDate = dateShift(logDate, 1);
    renderFoodLog();
  });

  // ---- History Rendering ----
  function renderHistory() {
    // Heatmap — last 35 days (5 weeks)
    heatmapContainer.innerHTML = '';
    const today = todayStr();
    const cellCount = 35;

    for (let i = cellCount - 1; i >= 0; i--) {
      const d = dateShift(today, -i);
      const totals = getTotalsForDate(d);
      const ratio = settings.calorieGoal > 0 ? totals.calories / settings.calorieGoal : 0;

      let level = 0;
      if (ratio > 0) level = 1;
      if (ratio > 0.4) level = 2;
      if (ratio > 0.7) level = 3;
      if (ratio >= 1) level = 4;

      const cell = document.createElement('div');
      cell.className = 'heatmap-cell';
      cell.style.setProperty('--cell-color', `var(--heatmap-${level})`);
      cell.innerHTML = `<div class="tooltip">${formatDate(d)}: ${totals.calories} kcal</div>`;
      cell.addEventListener('click', () => {
        logDate = d;
        switchView('food-log');
      });
      heatmapContainer.appendChild(cell);
    }

    // History list — distinct dates with meals, sorted desc
    const allDates = [...new Set(meals.map((m) => m.date))].sort().reverse();
    historyList.innerHTML = '';

    if (allDates.length === 0) {
      historyList.innerHTML = '<div class="empty-state"><p>No history yet — start logging meals!</p></div>';
      return;
    }

    allDates.slice(0, 30).forEach((d) => {
      const totals = getTotalsForDate(d);
      const ratio = Math.min(totals.calories / (settings.calorieGoal || 1), 1.3);
      const isOver = totals.calories > settings.calorieGoal;

      const entry = document.createElement('div');
      entry.className = 'history-entry';
      entry.innerHTML = `
        <div class="history-entry-date">
          ${formatDate(d)}
          <small>${totals.count} meal${totals.count !== 1 ? 's' : ''}</small>
        </div>
        <div class="history-entry-stats">
          <div class="history-stat">
            <span class="history-stat-value" style="${isOver ? 'color:var(--accent-warning)' : ''}">${totals.calories}</span>
            <span class="history-stat-label">kcal</span>
          </div>
          <div class="history-stat">
            <span class="history-stat-value">${totals.protein}g</span>
            <span class="history-stat-label">protein</span>
          </div>
          <div class="history-bar">
            <div class="history-bar-fill ${isOver ? 'over' : ''}" style="width: ${Math.min(ratio * 100, 100)}%"></div>
          </div>
        </div>
      `;

      entry.addEventListener('click', () => {
        logDate = d;
        switchView('food-log');
      });

      historyList.appendChild(entry);
    });
  }

  // ---- Settings Rendering ----
  function renderSettings() {
    settingCalorieGoal.value = settings.calorieGoal;
    settingProteinGoal.value = settings.proteinGoal;
    settingCarbsGoal.value = settings.carbsGoal;
    settingFatGoal.value = settings.fatGoal;
    settingWaterGoal.value = settings.waterGoal;
    renderPresetsList();
  }

  saveSettingsBtn.addEventListener('click', () => {
    settings.calorieGoal = Number(settingCalorieGoal.value) || DEFAULT_SETTINGS.calorieGoal;
    settings.proteinGoal = Number(settingProteinGoal.value) || DEFAULT_SETTINGS.proteinGoal;
    settings.carbsGoal = Number(settingCarbsGoal.value) || DEFAULT_SETTINGS.carbsGoal;
    settings.fatGoal = Number(settingFatGoal.value) || DEFAULT_SETTINGS.fatGoal;
    settings.waterGoal = Number(settingWaterGoal.value) || DEFAULT_SETTINGS.waterGoal;
    save(STORAGE_KEYS.settings, settings);
    showToast('Goals saved!');
    renderAll();
  });

  function renderPresetsList() {
    presetsList.innerHTML = '';
    if (presets.length === 0) {
      presetsList.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;padding:8px 0;">No presets yet.</p>';
      return;
    }

    presets.forEach((p) => {
      const item = document.createElement('div');
      item.className = 'preset-item';
      item.innerHTML = `
        <div class="preset-emoji">${p.emoji || '🍽️'}</div>
        <div class="preset-info">
          <div class="preset-name">${escapeHTML(p.name)}</div>
          <div class="preset-kcal">${p.calories} kcal • P:${p.protein || 0}g C:${p.carbs || 0}g F:${p.fat || 0}g</div>
        </div>
        <button class="preset-delete" data-preset-id="${p.id}" aria-label="Delete preset">×</button>
      `;

      item.querySelector('.preset-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        presets = presets.filter((pr) => pr.id !== p.id);
        save(STORAGE_KEYS.presets, presets);
        renderPresetsList();
        showToast('Preset removed', 'info');
      });

      presetsList.appendChild(item);
    });
  }

  // ---- Preset Modal ----
  addPresetBtn.addEventListener('click', () => {
    presetModal.classList.add('open');
    $('#preset-name').focus();
  });

  function closePresetModal() {
    presetModal.classList.remove('open');
    presetForm.reset();
  }

  presetModalClose.addEventListener('click', closePresetModal);
  presetCancel.addEventListener('click', closePresetModal);
  presetModal.addEventListener('click', (e) => {
    if (e.target === presetModal) closePresetModal();
  });

  presetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#preset-name').value.trim();
    const calories = Number($('#preset-calories').value) || 0;
    if (!name || !calories) {
      showToast('Please fill in name and calories', 'error');
      return;
    }

    presets.push({
      id: uid(),
      name,
      emoji: $('#preset-emoji').value || '🍽️',
      calories,
      protein: Number($('#preset-protein').value) || 0,
      carbs: Number($('#preset-carbs').value) || 0,
      fat: Number($('#preset-fat').value) || 0,
      category: $('#preset-category').value,
    });

    save(STORAGE_KEYS.presets, presets);
    closePresetModal();
    renderPresetsList();
    showToast('Preset added!');
  });

  // ---- Data Management ----
  exportDataBtn.addEventListener('click', () => {
    const data = {
      meals,
      settings,
      presets,
      waterLog,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calorieflow-backup-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported!', 'info');
  });

  importDataInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.meals) {
          meals = data.meals;
          save(STORAGE_KEYS.meals, meals);
        }
        if (data.settings) {
          settings = { ...DEFAULT_SETTINGS, ...data.settings };
          save(STORAGE_KEYS.settings, settings);
        }
        if (data.presets) {
          presets = data.presets;
          save(STORAGE_KEYS.presets, presets);
        }
        if (data.waterLog) {
          waterLog = data.waterLog;
          save(STORAGE_KEYS.water, waterLog);
        }
        showToast('Data imported successfully!');
        renderAll();
      } catch {
        showToast('Invalid file format', 'error');
      }
    };
    reader.readAsText(file);
    importDataInput.value = '';
  });

  clearDataBtn.addEventListener('click', async () => {
    const confirmed = await showConfirm(
      'Clear All Data?',
      'This will permanently delete all your meals, settings, and presets. This cannot be undone.'
    );
    if (confirmed) {
      meals = [];
      settings = { ...DEFAULT_SETTINGS };
      presets = [...DEFAULT_PRESETS];
      waterLog = {};
      save(STORAGE_KEYS.meals, meals);
      save(STORAGE_KEYS.settings, settings);
      save(STORAGE_KEYS.presets, presets);
      save(STORAGE_KEYS.water, waterLog);
      showToast('All data cleared', 'info');
      renderAll();
    }
  });

  // ---- Keyboard Shortcuts ----
  document.addEventListener('keydown', (e) => {
    // Escape to close modals
    if (e.key === 'Escape') {
      if (confirmModal.classList.contains('open')) {
        confirmModal.classList.remove('open');
        if (confirmResolve) confirmResolve(false);
      } else if (presetModal.classList.contains('open')) {
        closePresetModal();
      } else if (mealModal.classList.contains('open')) {
        closeMealModal();
      }
    }

    // Ctrl+N or Cmd+N to add meal (only when no modal is open)
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      if (!mealModal.classList.contains('open') && !presetModal.classList.contains('open')) {
        e.preventDefault();
        openMealModal();
      }
    }
  });

  // ---- Render All ----
  function renderAll() {
    if (currentView === 'dashboard') renderDashboard();
    if (currentView === 'food-log') renderFoodLog();
    if (currentView === 'history') renderHistory();
    if (currentView === 'settings') renderSettings();
  }

  // ---- Initialize ----
  function init() {
    logDate = todayStr();
    logDatePicker.value = logDate;
    renderDashboard();
  }

  init();
})();
