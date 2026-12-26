/**
 * 晴雨窗台 · 治愈专注小筑 — 核心实物交互与慢时光专注逻辑
 */
(function () {
  const STORAGE_KEY_TODOS = 'cozy_window_todos_v1';
  const STORAGE_KEY_TICKETS = 'cozy_window_tickets_v1';

  const WEATHER_CYCLE = [
    { id: 'sunny', label: '晴昼午后', tip: '晴雨风铃 · 晴昼午后（微风鸟鸣）' },
    { id: 'rain', label: '微雨黄昏', tip: '晴雨风铃 · 微雨黄昏（细雨落窗）' },
    { id: 'night', label: '萤火星夜', tip: '晴雨风铃 · 萤火星夜（晚风虫鸣）' }
  ];

  const WINDOW_CYCLE = [
    { id: 'closed', label: '轻掩隔音', tip: '木格窗 · 已关窗（隔着玻璃听闷声）' },
    { id: 'cracked', label: '微开一缝', tip: '木格窗 · 微开一缝（轻风细雨入室）' },
    { id: 'open', label: '半扇敞开', tip: '木格窗 · 半扇推开（窗外声景清透）' }
  ];

  const LAMP_CYCLE = [
    { id: 'warm', label: '柔和暖光', tip: '黄铜拉绳台灯 · 柔和暖光' },
    { id: 'bright', label: '明亮阅读光', tip: '黄铜拉绳台灯 · 明亮阅读光' },
    { id: 'off', label: '暂熄台灯', tip: '黄铜拉绳台灯 · 已熄灭（拉绳点亮）' }
  ];

  const RADIO_CHANNELS = [
    { id: 0, short: '静谧', tip: '木质收音机 · 已关闭（拧旋钮选台）', needleX: 0, knobDeg: -35 },
    { id: 1, short: '午后木吉他', tip: '木质收音机 · CH.1 午后木吉他与风琴', needleX: 10, knobDeg: 15 },
    { id: 2, short: '雨后八音盒', tip: '木质收音机 · CH.2 雨后清澈八音盒', needleX: 21, knobDeg: 68 },
    { id: 3, short: '黑胶电钢琴', tip: '木质收音机 · CH.3 深夜黑胶电钢琴', needleX: 31, knobDeg: 122 }
  ];

  const RADIO_VOLS = [
    { id: 0, label: '轻柔', deg: -42 },
    { id: 1, label: '适中', deg: 0 },
    { id: 2, label: '饱满', deg: 46 }
  ];

  const TEA_PRESETS = [
    { minutes: 25, name: '桂花乌龙', shortLabel: '25m', color: '#c9843b', flowerIcon: '✿' },
    { minutes: 15, name: '洋甘菊茶', shortLabel: '15m', color: '#deb04b', flowerIcon: '❀' },
    { minutes: 45, name: '炭焙红茶', shortLabel: '45m', color: '#a8512b', flowerIcon: '❁' },
    { minutes: 1, name: '新芽试饮茶', shortLabel: '1m', color: '#7da362', flowerIcon: '✾' }
  ];

  const HEALING_POEMS = [
    '“茶烟轻扬，窗外的风替你记下了这段安静的时光。”',
    '“不必追赶钟表，水培瓶里的小花也正按自己的节奏盛开。”',
    '“认真度过的每一盏茶工夫，都会在心底留下温热的余香。”',
    '“小猫翻了个身，你也在不知不觉间轻轻走完了一段路。”',
    '“慢下来并不是停驻，而是把心安稳地放回自己手边。”'
  ];

  const audio = new window.CozyAudioEngine();
  const atmosphere = new window.SceneAtmosphere();

  // 应用核心状态
  const state = {
    weatherIdx: 0,
    windowIdx: 1, // 默认微开一缝
    lampIdx: 0,   // 默认柔和暖光
    catPurring: false,
    candleLit: false,
    radioChannel: 0,
    radioVol: 1,

    teaPresetIdx: 0,
    focusStatus: 'idle', // 'idle' | 'running' | 'paused'
    totalSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    focusTickId: null,

    touchCount: 0,
    guidesVisible: true,

    todos: [],
    activeTodoId: null,
    tickets: [],
    pendingTicket: null
  };

  // DOM 元素
  const stage = document.getElementById('stage');
  const tooltip = document.getElementById('paperTooltip');
  const guideOverlay = document.getElementById('guideOverlay');
  const btnGuidePins = document.getElementById('btnGuidePins');

  const objWindowSash = document.getElementById('objWindowSash');
  const objWindChime = document.getElementById('objWindChime');
  const objCat = document.getElementById('objCat');
  const objRadioDial = document.getElementById('objRadioDial');
  const objRadioVol = document.getElementById('objRadioVol');
  const objLampCord = document.getElementById('objLampCord');
  const objCandle = document.getElementById('objCandle');
  const objTeaMug = document.getElementById('objTeaMug');
  const objTeaTimer = document.getElementById('objTeaTimer');
  const objTinBox = document.getElementById('objTinBox');

  const radioNeedle = document.getElementById('radioNeedle');
  const radioKnobIndicator = document.getElementById('radioKnobIndicator');
  const radioVolTick = document.getElementById('radioVolTick');
  const candleSmoke = document.getElementById('candleSmoke');

  const teaLiquid = document.getElementById('teaLiquid');
  const mugTimeWhisper = document.getElementById('mugTimeWhisper');
  const timerDialHand = document.getElementById('timerDialHand');
  const timerPresetLabel = document.getElementById('timerPresetLabel');

  const leafPair1 = document.getElementById('leafPair1');
  const leafPair2 = document.getElementById('leafPair2');
  const flowerBloom = document.getElementById('flowerBloom');

  const notebookDate = document.getElementById('notebookDate');
  const currentTeaName = document.getElementById('currentTeaName');
  const btnToggleFocus = document.getElementById('btnToggleFocus');
  const teaWhisperText = document.getElementById('teaWhisperText');
  const teaProgressFill = document.getElementById('teaProgressFill');
  const ambientSummary = document.getElementById('ambientSummary');

  const todoListEl = document.getElementById('todoList');
  const todoForm = document.getElementById('todoForm');
  const todoInput = document.getElementById('todoInput');

  const teaCompleteCard = document.getElementById('teaCompleteCard');
  const completeTitle = document.getElementById('completeTitle');
  const completeTaskLine = document.getElementById('completeTaskLine');
  const completePoem = document.getElementById('completePoem');
  const btnCollectCard = document.getElementById('btnCollectCard');

  const tinCountBadge = document.getElementById('tinCountBadge');
  const tinBoxModal = document.getElementById('tinBoxModal');
  const tinStatsText = document.getElementById('tinStatsText');
  const tinCardsGrid = document.getElementById('tinCardsGrid');
  const btnCloseTin = document.getElementById('btnCloseTin');

  /* ==================== 本地存储读取与初始化 ==================== */
  function loadPersistedData() {
    try {
      const savedTodos = JSON.parse(localStorage.getItem(STORAGE_KEY_TODOS) || 'null');
      if (Array.isArray(savedTodos) && savedTodos.length > 0) {
        state.todos = savedTodos;
      } else {
        state.todos = [
          { id: 't1', text: '安静读几页手边的书', done: false },
          { id: 't2', text: '整理思绪，推进手头最重要的一件事', done: false },
          { id: 't3', text: '伸个懒腰，听一会儿窗外的风声', done: true }
        ];
      }
      const firstUndone = state.todos.find((t) => !t.done);
      state.activeTodoId = firstUndone ? firstUndone.id : (state.todos[0] && state.todos[0].id);

      const savedTickets = JSON.parse(localStorage.getItem(STORAGE_KEY_TICKETS) || '[]');
      if (Array.isArray(savedTickets)) {
        state.tickets = savedTickets;
      }
    } catch (_) {
      state.todos = [{ id: 't1', text: '泡一杯热茶，慢下来专注片刻', done: false }];
      state.activeTodoId = 't1';
      state.tickets = [];
    }
  }

  function saveTodos() {
    try {
      localStorage.setItem(STORAGE_KEY_TODOS, JSON.stringify(state.todos));
    } catch (_) {}
  }

  function saveTickets() {
    try {
      localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(state.tickets));
    } catch (_) {}
  }

  /* ==================== 悬浮小纸签微提示 ==================== */
  let tooltipTimer = null;

  function showTooltipFor(targetEl, text, autoHideMs = 0) {
    if (!targetEl || !text) return;
    const stageRect = stage.getBoundingClientRect();
    const rect = targetEl.getBoundingClientRect();
    const x = rect.left - stageRect.left + rect.width * 0.5;
    const y = Math.max(36, rect.top - stageRect.top);

    tooltip.textContent = text;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
    tooltip.classList.add('is-visible');

    if (tooltipTimer) clearTimeout(tooltipTimer);
    if (autoHideMs > 0) {
      tooltipTimer = setTimeout(() => {
        tooltip.classList.remove('is-visible');
      }, autoHideMs);
    }
  }

  function hideTooltip() {
    if (tooltipTimer) clearTimeout(tooltipTimer);
    tooltip.classList.remove('is-visible');
  }

  function noteUserTouch() {
    audio.ensureContext();
    state.touchCount++;
    // 用户亲自探索触摸 3 次实物后，自动温柔收起引导小标，还画面一片纯净
    if (state.touchCount === 3 && state.guidesVisible) {
      setGuidesVisible(false);
    }
  }

  function setGuidesVisible(visible) {
    state.guidesVisible = visible;
    guideOverlay.classList.toggle('is-visible', visible);
    btnGuidePins.textContent = visible ? '✦ 收起指引' : '✦ 触碰指引';
  }

  /* ==================== 场景与手帐状态同步 ==================== */
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function getActiveTaskText() {
    const item = state.todos.find((t) => t.id === state.activeTodoId && !t.done);
    return item ? item.text : '享受一段不被打扰的安静时光';
  }

  function syncSceneUI() {
    const weather = WEATHER_CYCLE[state.weatherIdx];
    const win = WINDOW_CYCLE[state.windowIdx];
    const lamp = LAMP_CYCLE[state.lampIdx];
    const radio = RADIO_CHANNELS[state.radioChannel];
    const vol = RADIO_VOLS[state.radioVol];
    const tea = TEA_PRESETS[state.teaPresetIdx];

    document.body.dataset.weather = weather.id;
    document.body.dataset.window = win.id;
    document.body.dataset.lamp = lamp.id;
    document.body.dataset.cat = state.catPurring ? 'purring' : 'sleeping';
    document.body.dataset.candle = state.candleLit ? 'lit' : 'unlit';
    document.body.dataset.radioOn = state.radioChannel > 0 ? 'true' : 'false';
    document.body.dataset.focus = state.focusStatus;

    // 同步画布天气与灯光
    atmosphere.setState({
      weather: weather.id,
      windowState: win.id,
      lampState: lamp.id
    });

    // 同步 Web Audio 合成器
    audio.updateSceneAudio({
      weather: weather.id,
      windowState: win.id,
      catPurring: state.catPurring,
      candleLit: state.candleLit,
      radioChannel: state.radioChannel,
      radioVolLevel: state.radioVol
    });

    // 收音机指针与旋钮角度
    radioNeedle.setAttribute('transform', `translate(${radio.needleX}, 0)`);
    radioKnobIndicator.setAttribute('transform', `rotate(${radio.knobDeg})`);
    radioVolTick.setAttribute('transform', `rotate(${vol.deg})`);

    // 茶汤色泽与发条指针旋转
    teaLiquid.setAttribute('fill', tea.color);
    timerPresetLabel.textContent = tea.shortLabel;
    mugTimeWhisper.textContent = formatTime(state.remainingSeconds);

    const progress = state.totalSeconds > 0
      ? Math.min(1, Math.max(0, 1 - state.remainingSeconds / state.totalSeconds))
      : 0;

    // 发条指针随剩余时间回旋（满格 260° -> 归零 0°）
    const handAngle = Math.round((1 - progress) * 240);
    timerDialHand.setAttribute('transform', `translate(42, 40) rotate(${handAngle})`);

    // 水培植物随泡茶专注进度抽芽开花
    leafPair1.classList.toggle('is-grown', state.focusStatus === 'idle' || progress >= 0.08);
    leafPair2.classList.toggle('is-grown', progress >= 0.42);
    flowerBloom.classList.toggle('is-bud', progress >= 0.75 && progress < 0.995);
    flowerBloom.classList.toggle('is-grown', progress >= 0.995);

    // 手帐左页日期、茶歇状态与环境摘要
    const now = new Date();
    notebookDate.textContent = `${now.getMonth() + 1}月${now.getDate()}日 · ${weather.label}`;
    currentTeaName.textContent = `${tea.name} · ${formatTime(state.remainingSeconds)}`;
    teaProgressFill.style.width = `${(progress * 100).toFixed(1)}%`;

    if (state.focusStatus === 'running') {
      btnToggleFocus.textContent = '暂停茶歇';
      teaWhisperText.textContent = `正在陪伴：「${getActiveTaskText()}」`;
    } else if (state.focusStatus === 'paused') {
      btnToggleFocus.textContent = '继续温茶';
      teaWhisperText.textContent = `茶已暂歇，准备好时轻触茶杯继续：「${getActiveTaskText()}」`;
    } else {
      btnToggleFocus.textContent = '泡一壶茶';
      teaWhisperText.textContent = `陪伴小事：「${getActiveTaskText()}」· 轻触茶杯开始`;
    }

    const extras = [];
    if (state.catPurring) extras.push('小猫呼噜中');
    if (state.candleLit) extras.push('烛火噼啪');
    ambientSummary.innerHTML = [
      `<span>木窗：${win.label}</span>`,
      `<span>电台：${radio.short}${state.radioChannel > 0 ? `(${vol.label})` : ''}</span>`,
      extras.length ? `<span>${extras.join(' · ')}</span>` : `<span>台灯：${lamp.label}</span>`
    ].join('');

    tinCountBadge.textContent = String(state.tickets.length);
  }

  /* ==================== 泡茶专注计时仪式 ==================== */
  function toggleFocusRitual() {
    noteUserTouch();
    if (state.focusStatus === 'running') {
      state.focusStatus = 'paused';
      clearInterval(state.focusTickId);
      state.focusTickId = null;
      audio.playKnobClick(520);
      showTooltipFor(objTeaMug, `热茶暂歇 · 剩余 ${formatTime(state.remainingSeconds)}`, 1800);
    } else {
      if (state.remainingSeconds <= 0) {
        state.remainingSeconds = state.totalSeconds;
      }
      state.focusStatus = 'running';
      audio.playTeaStart();
      showTooltipFor(objTeaMug, `已注水泡茶 · 陪伴你专注 ${formatTime(state.remainingSeconds)}`, 2200);

      clearInterval(state.focusTickId);
      state.focusTickId = setInterval(() => {
        if (state.remainingSeconds > 0) {
          state.remainingSeconds--;
          syncSceneUI();
        }
        if (state.remainingSeconds <= 0) {
          completeFocusRitual();
        }
      }, 1000);
    }
    syncSceneUI();
  }

  function cycleTeaPreset() {
    noteUserTouch();
    if (state.focusStatus === 'running') {
      showTooltipFor(objTeaTimer, '茶正温着呢，先点茶杯暂停再换茶哦', 2000);
      audio.playKnobClick(420);
      return;
    }
    state.teaPresetIdx = (state.teaPresetIdx + 1) % TEA_PRESETS.length;
    const tea = TEA_PRESETS[state.teaPresetIdx];
    state.focusStatus = 'idle';
    state.totalSeconds = tea.minutes * 60;
    state.remainingSeconds = state.totalSeconds;
    audio.playKnobClick(880);
    syncSceneUI();
    showTooltipFor(objTeaTimer, `已上紧发条 · ${tea.name}（${tea.minutes} 分钟）`, 2000);
  }

  function completeFocusRitual() {
    clearInterval(state.focusTickId);
    state.focusTickId = null;
    state.focusStatus = 'idle';
    audio.playTeaCompleteBell();

    // 让水培花朵完全绽放
    flowerBloom.classList.remove('is-bud');
    flowerBloom.classList.add('is-grown');

    const tea = TEA_PRESETS[state.teaPresetIdx];
    const weather = WEATHER_CYCLE[state.weatherIdx];
    const taskName = getActiveTaskText();
    const poem = HEALING_POEMS[Math.floor(Math.random() * HEALING_POEMS.length)];
    const now = new Date();
    const dateStr = `${now.getMonth() + 1}月${now.getDate()}日 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    state.pendingTicket = {
      id: `tk_${Date.now()}`,
      date: dateStr,
      weather: weather.label,
      teaName: `${tea.name} · ${tea.minutes}m`,
      flowerIcon: tea.flowerIcon,
      task: taskName,
      poem
    };

    completeTitle.textContent = `${tea.name} · ${tea.minutes} 分钟`;
    completeTaskLine.textContent = `陪伴事项：${taskName}`;
    completePoem.textContent = poem;
    document.querySelector('.card-flower-art').textContent = tea.flowerIcon;
    teaCompleteCard.hidden = false;

    // 重置下一壶茶时长准备
    state.remainingSeconds = state.totalSeconds;
    syncSceneUI();
    flowerBloom.classList.add('is-grown');
  }

  /* ==================== 手帐本待办渲染与交互 ==================== */
  function renderTodos() {
    todoListEl.innerHTML = '';
    state.todos.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'todo-item'
        + (item.done ? ' is-done' : '')
        + (item.id === state.activeTodoId && !item.done ? ' is-active' : '');

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'todo-check';
      checkBtn.setAttribute('aria-label', item.done ? '标记为未完成' : '标记为已完成');
      checkBtn.addEventListener('click', () => {
        audio.ensureContext();
        audio.playPencilRustle();
        item.done = !item.done;
        if (item.done && state.activeTodoId === item.id) {
          const next = state.todos.find((t) => !t.done);
          state.activeTodoId = next ? next.id : null;
        } else if (!item.done && !state.activeTodoId) {
          state.activeTodoId = item.id;
        }
        saveTodos();
        renderTodos();
        syncSceneUI();
      });

      const span = document.createElement('span');
      span.className = 'todo-text';
      span.textContent = item.text;
      span.title = '点击设为当前泡茶陪伴的小事';
      span.addEventListener('click', () => {
        audio.ensureContext();
        audio.playPencilRustle();
        if (item.done) item.done = false;
        state.activeTodoId = item.id;
        saveTodos();
        renderTodos();
        syncSceneUI();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'todo-del';
      delBtn.textContent = '×';
      delBtn.title = '擦除这一行';
      delBtn.addEventListener('click', () => {
        audio.ensureContext();
        audio.playPencilRustle();
        state.todos = state.todos.filter((t) => t.id !== item.id);
        if (state.activeTodoId === item.id) {
          const next = state.todos.find((t) => !t.done);
          state.activeTodoId = next ? next.id : null;
        }
        saveTodos();
        renderTodos();
        syncSceneUI();
      });

      li.appendChild(checkBtn);
      li.appendChild(span);
      li.appendChild(delBtn);
      todoListEl.appendChild(li);
    });
  }

  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = todoInput.value.trim();
    if (!val) return;
    audio.ensureContext();
    audio.playPencilRustle();
    const newItem = {
      id: `td_${Date.now()}`,
      text: val,
      done: false
    };
    state.todos.unshift(newItem);
    state.activeTodoId = newItem.id;
    todoInput.value = '';
    saveTodos();
    renderTodos();
    syncSceneUI();
  });

  /* ==================== 复古铁皮茶签收藏盒 ==================== */
  function renderTinBox() {
    tinStatsText.textContent = `已珍藏 ${state.tickets.length} 枚安静茶签（保存在本地浏览器中）`;
    tinCardsGrid.innerHTML = '';

    if (state.tickets.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-tin-hint';
      empty.innerHTML = '铁皮盒里还空着呢 ✿<br>点一点桌上的粗陶热茶杯（可先拨发条选 <strong>1m</strong> 快速体验），<br>泡完第一盏茶就能收获一枚押花书签。';
      tinCardsGrid.appendChild(empty);
      return;
    }

    state.tickets.forEach((tk) => {
      const card = document.createElement('article');
      card.className = 'saved-tea-ticket';
      card.innerHTML = `
        <div class="ticket-top">
          <span>${tk.date}</span>
          <span>${tk.weather}</span>
        </div>
        <div class="ticket-tea">${tk.flowerIcon || '✿'} ${escapeHtml(tk.teaName)}</div>
        <div class="ticket-task">陪伴：${escapeHtml(tk.task)}</div>
        <div class="ticket-note">${escapeHtml(tk.poem)}</div>
      `;
      tinCardsGrid.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ==================== 绑定全部实物点击、键盘与悬停说明 ==================== */
  function bindInteractiveObject(el, getHoverTip, onActivate) {
    el.addEventListener('mouseenter', () => {
      showTooltipFor(el, getHoverTip());
    });
    el.addEventListener('mouseleave', hideTooltip);
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onActivate();
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onActivate();
      }
    });
  }

  // 1. 推拉木格窗
  bindInteractiveObject(
    objWindowSash,
    () => `${WINDOW_CYCLE[state.windowIdx].tip}（点击推拉）`,
    () => {
      noteUserTouch();
      const nextIdx = (state.windowIdx + 1) % WINDOW_CYCLE.length;
      audio.playWindowSlide(nextIdx === 0);
      state.windowIdx = nextIdx;
      syncSceneUI();
      showTooltipFor(objWindowSash, WINDOW_CYCLE[state.windowIdx].tip, 1900);
    }
  );

  // 2. 轻触晴雨玻璃风铃
  bindInteractiveObject(
    objWindChime,
    () => `${WEATHER_CYCLE[state.weatherIdx].tip}（轻触切换昼夜晴雨）`,
    () => {
      noteUserTouch();
      state.weatherIdx = (state.weatherIdx + 1) % WEATHER_CYCLE.length;
      audio.playWindChime();
      objWindChime.classList.remove('is-ringing');
      void objWindChime.offsetWidth;
      objWindChime.classList.add('is-ringing');
      syncSceneUI();
      showTooltipFor(objWindChime, WEATHER_CYCLE[state.weatherIdx].tip, 2000);
    }
  );

  // 3. 摸摸打盹的橘白小猫
  bindInteractiveObject(
    objCat,
    () => state.catPurring ? '橘白小猫 · 呼噜呼噜治愈陪伴中（再摸轻哄入睡）' : '橘白小猫 · 香甜打盹中（摸一摸开启呼噜声）',
    () => {
      noteUserTouch();
      state.catPurring = !state.catPurring;
      audio.playCatTrill();
      objCat.classList.remove('is-petted');
      void objCat.offsetWidth;
      objCat.classList.add('is-petted');
      syncSceneUI();
      showTooltipFor(
        objCat,
        state.catPurring ? '喵呜~ 小猫蹭了蹭你，发出了治愈呼噜声' : '小猫蜷起爪子，安静睡着了',
        2100
      );
    }
  );

  // 4. 拧动收音机选台大旋钮
  bindInteractiveObject(
    objRadioDial,
    () => `${RADIO_CHANNELS[state.radioChannel].tip}（点击换台）`,
    () => {
      noteUserTouch();
      state.radioChannel = (state.radioChannel + 1) % RADIO_CHANNELS.length;
      audio.playKnobClick(680 + state.radioChannel * 90);
      syncSceneUI();
      // 换到有声频道时立即弹响一缕轻音反馈
      if (state.radioChannel > 0) {
        audio._stepGenerativeRadio();
      }
      showTooltipFor(objRadioDial, RADIO_CHANNELS[state.radioChannel].tip, 2100);
    }
  );

  // 5. 收音机黄铜音量小拨轮
  bindInteractiveObject(
    objRadioVol,
    () => `电台音量拨轮 · 当前${RADIO_VOLS[state.radioVol].label}（点击切换三档）`,
    () => {
      noteUserTouch();
      state.radioVol = (state.radioVol + 1) % RADIO_VOLS.length;
      audio.playKnobClick(960);
      syncSceneUI();
      showTooltipFor(objRadioVol, `电台音量已调至：${RADIO_VOLS[state.radioVol].label}`, 1600);
    }
  );

  // 6. 拉绳台灯
  bindInteractiveObject(
    objLampCord,
    () => `${LAMP_CYCLE[state.lampIdx].tip}（轻拽拉绳调光）`,
    () => {
      noteUserTouch();
      state.lampIdx = (state.lampIdx + 1) % LAMP_CYCLE.length;
      audio.playLampClick();
      objLampCord.classList.remove('is-pulled');
      void objLampCord.offsetWidth;
      objLampCord.classList.add('is-pulled');
      syncSceneUI();
      showTooltipFor(objLampCord, LAMP_CYCLE[state.lampIdx].tip, 1800);
    }
  );

  // 7. 木芯香薰蜡烛
  bindInteractiveObject(
    objCandle,
    () => state.candleLit ? '木芯香薰蜡烛 · 篝火噼啪温暖燃烧中（点击吹灭）' : '木芯香薰蜡烛 · 未点燃（点击点亮篝火白噪音）',
    () => {
      noteUserTouch();
      state.candleLit = !state.candleLit;
      audio.playCandleToggle(state.candleLit);
      if (!state.candleLit) {
        candleSmoke.classList.remove('is-smoking');
        void candleSmoke.offsetWidth;
        candleSmoke.classList.add('is-smoking');
      }
      syncSceneUI();
      showTooltipFor(
        objCandle,
        state.candleLit ? '已点亮木芯蜡烛 · 细碎温暖噼啪声' : '轻轻吹灭了烛火，留下一缕青烟',
        2000
      );
    }
  );

  // 8. 粗陶热茶杯（开始/暂停专注）
  bindInteractiveObject(
    objTeaMug,
    () => state.focusStatus === 'running'
      ? `热茶温泡中 · 剩余 ${formatTime(state.remainingSeconds)}（点击暂歇）`
      : `手作粗陶茶杯 · 点击泡一壶「${TEA_PRESETS[state.teaPresetIdx].name}」开启专注`,
    toggleFocusRitual
  );

  btnToggleFocus.addEventListener('click', toggleFocusRitual);

  // 9. 原木发条计时器（切换茶歇时长）
  bindInteractiveObject(
    objTeaTimer,
    () => {
      const tea = TEA_PRESETS[state.teaPresetIdx];
      return `原木发条计时器 · ${tea.name} ${tea.minutes} 分钟（点击切换 25m / 15m / 45m / 1m）`;
    },
    cycleTeaPreset
  );

  // 10. 复古铁皮茶签收藏盒
  bindInteractiveObject(
    objTinBox,
    () => `复古铁皮茶签盒 · 已珍藏 ${state.tickets.length} 枚书签（点击打开）`,
    () => {
      noteUserTouch();
      audio.playKnobClick(610);
      renderTinBox();
      tinBoxModal.hidden = false;
    }
  );

  btnCollectCard.addEventListener('click', () => {
    audio.ensureContext();
    audio.playPencilRustle();
    if (state.pendingTicket) {
      state.tickets.unshift(state.pendingTicket);
      state.pendingTicket = null;
      saveTickets();
    }
    teaCompleteCard.hidden = true;
    syncSceneUI();
    showTooltipFor(objTinBox, '已收进桌角铁皮盒，随时可以打开翻看 ✿', 2400);
  });

  btnCloseTin.addEventListener('click', () => {
    audio.playKnobClick(480);
    tinBoxModal.hidden = true;
  });

  tinBoxModal.addEventListener('click', (e) => {
    if (e.target === tinBoxModal) {
      tinBoxModal.hidden = true;
    }
  });

  btnGuidePins.addEventListener('click', () => {
    audio.ensureContext();
    audio.playKnobClick(780);
    setGuidesVisible(!state.guidesVisible);
  });

  /* ==================== 启动初始化 ==================== */
  loadPersistedData();
  renderTodos();
  setGuidesVisible(true);
  syncSceneUI();
})();
