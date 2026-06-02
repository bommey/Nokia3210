(function() {
  const screenBody = document.getElementById('screen-body');
  const softLeft = document.getElementById('soft-left');
  const softRight = document.getElementById('soft-right');
  const phone = document.getElementById('phone');

  // === State ===
  const state = {
    view: 'sms-sent',
    menuIndex: 0,
    submenuIndex: 0,
    listIndex: 0,
    detailIndex: 0,
    currentMenu: null,
    input: '',
    smsText: '',
    smsRecipient: '',
    smsStage: 'compose', // compose | recipient
    callTimer: null,
    callSeconds: 0,
    callTarget: '',
    callDirection: '', // 'in' | 'out' | 'missed'
    snake: null,
    lastKey: '',
    lastKeyTime: 0,
    multiTapIndex: 0,
    calendar: {
      cursor: new Date(),
      view: 'month' // month | day
    },
    contacts: [
      { name: 'Mama', number: '01511234567' },
      { name: 'Papa', number: '01629876543' },
      { name: 'Felix', number: '01707654321' },
      { name: 'Hidden Games', number: '0301234567' },
      { name: 'Pizza Express', number: '030999888' },
      { name: 'Tom', number: '01755551234' }
    ],
    callHistory: [
      { type: 'out', name: 'Felix', number: '01707654321', time: 'Heute 08:45' },
      { type: 'in', name: 'Hidden Games', number: '0301234567', time: 'Gestern 17:30' },
      { type: 'out', name: 'Pizza Express', number: '030999888', time: 'Gestern 12:15' },
      { type: 'in', name: 'Papa', number: '01629876543', time: 'Mo. 19:22' }
    ],
    messages: {
      inbox: [
        { from: 'gelöscht', text: '', time: '', read: true, deleted: true },
        { from: 'gelöscht', text: '', time: '', read: true, deleted: true },
        { from: 'gelöscht', text: '', time: '', read: true, deleted: true }
      ],
      sent: [
        { to: 'Hidden Games', text: 'hey, ich will noch einen Job.', time: 'Mo 14:22' },
        { to: 'Hidden Games', text: 'bin bereit, melde dich doch mal', time: 'Di 09:48' },
        { to: 'Hidden Games', text: 'hallo? wieso wird sich da nicht zurück gemeldet. wie unhöflich. Ich weiß, dass du im KGV abhängst. Dort finde ich dich. Kenne mich aus', time: 'Mi 17:03' }
      ]
    },
    settings: {
      ringtone: 'Nokia Tune',
      volume: 3,
      vibrate: true,
      language: 'Deutsch',
      backlight: 'An',
      keypadTone: true
    },
    calendarEvents: {
      // key: 'YYYY-MM-DD'
      '2026-05-22': ['Demo bei Hidden Games', 'Pizza mit Felix'],
      '2026-05-25': ['Geburtstag Mama'],
      '2026-05-28': ['Zahnarzt 14:00']
    },
    previousView: null,
    messageText: ''
  };

  const MAIN_MENU = [
    { id: 'phone',     label: 'Telefon',      icon: '☎' },
    { id: 'messages',  label: 'Nachrichten',  icon: '✉' },
    { id: 'calendar',  label: 'Kalender',     icon: '📅', locked: true },
    { id: 'settings',  label: 'Einstellung',  icon: '⚙', locked: true }
  ];

  const SUBMENUS = {
    messages: [
      { id: 'sms-new',     label: 'Neue Nachricht' },
      { id: 'sms-inbox',   label: 'Empfangene Nachrichten' },
      { id: 'sms-sent',    label: 'Gesendete Nachrichten' }
    ],
    phone: [
      { id: 'pb-list',   label: 'Telefonbuch' },
      { id: 'pb-new',    label: 'Neuer Eintrag' },
      { id: 'cl-missed', label: 'Verpasste Anrufe' },
      { id: 'cl-in',     label: 'Eingegangene Anrufe' },
      { id: 'cl-out',    label: 'Gewählte Nummern' },
      { id: 'cl-clear',  label: 'Liste löschen' }
    ],
    calendar: [
      { id: 'cal-month', label: 'Monatsansicht' },
      { id: 'cal-today', label: 'Heute' },
      { id: 'cal-new',   label: 'Neuer Termin' }
    ],
    settings: [
      { id: 'set-ring',    label: 'Klingelton' },
      { id: 'set-vol',     label: 'Lautstärke' },
      { id: 'set-vibrate', label: 'Vibration' },
      { id: 'set-light',   label: 'Beleuchtung' },
      { id: 'set-tone',    label: 'Tastentöne' },
      { id: 'set-lang',    label: 'Sprache' },
      { id: 'set-info',    label: 'Telefon-Info' }
    ]
  };

  const RINGTONES = ['Nokia Tune', 'Mosquito', 'Bumble Bee', 'Knock Knock', 'Samba', 'Stille'];
  const LANGUAGES = ['Deutsch', 'English', 'Français', 'Español', 'Italiano'];
  const LIGHT_MODES = ['An', 'Aus', 'Automatisch'];

  const MULTITAP = {
    '1': ['.', ',', '?', '!', '1'],
    '2': ['a', 'b', 'c', '2', 'ä'],
    '3': ['d', 'e', 'f', '3'],
    '4': ['g', 'h', 'i', '4'],
    '5': ['j', 'k', 'l', '5'],
    '6': ['m', 'n', 'o', '6', 'ö'],
    '7': ['p', 'q', 'r', 's', '7', 'ß'],
    '8': ['t', 'u', 'v', '8', 'ü'],
    '9': ['w', 'x', 'y', 'z', '9'],
    '0': [' ', '0']
  };

  const MONTHS = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  const WEEKDAYS_SHORT = ['Mo','Di','Mi','Do','Fr','Sa','So'];

  // === Render dispatch ===
  function render() {
    const renderers = {
      'idle': renderIdle,
      'menu': renderMenu,
      'submenu': renderSubmenu,
      'sms-new': renderSmsCompose,
      'sms-inbox': renderInbox,
      'sms-sent': renderSent,
      'sms-drafts': renderDrafts,
      'sms-detail': renderSmsDetail,
      'calllog-list': renderCallLog,
      'phonebook-list': renderPhonebook,
      'phonebook-detail': renderPhonebookDetail,
      'phonebook-new-name': renderNewContactName,
      'phonebook-new-number': renderNewContactNumber,
      'calendar-month': renderCalendarMonth,
      'calendar-day': renderCalendarDay,
      'settings-ringtone': renderRingtoneSetting,
      'settings-volume': renderVolumeSetting,
      'settings-language': renderLanguageSetting,
      'settings-light': renderLightSetting,
      'settings-info': renderInfo,
      'dialer': renderDialer,
      'call-incoming': renderCallIncoming,
      'call-active': renderCallActive,
      'message': renderMessage
    };
    const fn = renderers[state.view] || renderIdle;
    fn();
  }

  // === Views ===
  function renderIdle() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const days = ['So','Mo','Di','Mi','Do','Fr','Sa'];
    const dateStr = `${days[now.getDay()]} ${now.getDate()}.${now.getMonth()+1}.${now.getFullYear()}`;
    const missedCount = state.callHistory.filter(c => c.type === 'missed').length;
    const unreadCount = state.messages.inbox.filter(m => !m.read).length;
    let badges = '';
    if (missedCount > 0) badges += `<div style="font-size:10px;">${missedCount} verpasst</div>`;
    if (unreadCount > 0) badges += `<div style="font-size:10px;">${unreadCount} neue SMS</div>`;
    screenBody.innerHTML = `
      <div class="center-text">
        <div class="big-clock">${hh}:${mm}</div>
        <div class="date-text">${dateStr}</div>
        ${badges}
      </div>
    `;
    softLeft.textContent = 'Menü';
    softRight.textContent = 'Namen';
  }

  function renderMenu() {
    let html = '<div class="icon-grid">';
    MAIN_MENU.forEach((item, i) => {
      let cls = 'icon-tile';
      if (i === state.menuIndex) cls += ' active';
      if (item.locked) cls += ' locked';
      const lockBadge = item.locked ? '<div class="lock-badge">🔒</div>' : '';
      html += `<div class="${cls}">
        ${lockBadge}
        <div class="icon">${item.icon}</div>
        <div class="label">${item.label}</div>
      </div>`;
    });
    html += '</div>';
    screenBody.innerHTML = html;
    softLeft.textContent = 'Wählen';
    softRight.textContent = 'Zurück';
  }

  function renderSubmenu() {
    const sub = SUBMENUS[state.currentMenu] || [];
    const parent = MAIN_MENU.find(m => m.id === state.currentMenu);
    // Fenster von max. 6 sichtbaren Einträgen um den aktiven herum
    const maxVisible = 6;
    let start = 0;
    if (sub.length > maxVisible) {
      start = Math.max(0, Math.min(sub.length - maxVisible, state.submenuIndex - 2));
    }
    const end = Math.min(sub.length, start + maxVisible);

    let html = `<div class="menu-title">${parent ? parent.label : ''}</div>`;
    html += '<ul class="menu-list">';
    for (let i = start; i < end; i++) {
      const cls = i === state.submenuIndex ? 'menu-item active' : 'menu-item';
      html += `<li class="${cls}">${sub[i].label}</li>`;
    }
    html += '</ul>';
    if (sub.length > maxVisible) {
      html += `<div style="text-align:center;font-size:9px;margin-top:2px;opacity:0.7;">${state.submenuIndex + 1}/${sub.length}</div>`;
    }
    screenBody.innerHTML = html;
    softLeft.textContent = 'OK';
    softRight.textContent = 'Zurück';
  }

  // --- Messages ---
  function renderSmsCompose() {
    const display = state.smsText || '';
    screenBody.innerHTML = `
      <div class="menu-title">Neue Nachricht</div>
      <div class="input-line">${escapeHtml(display)}<span class="cursor"></span></div>
      <div style="text-align:center;font-size:9px;margin-top:6px;opacity:0.7;">
        ${display.length}/160 Zeichen
      </div>
      <div style="text-align:center;font-size:9px;margin-top:2px;opacity:0.6;">
        * = Leerzeichen
      </div>
    `;
    softLeft.textContent = 'Senden';
    softRight.textContent = display.length > 0 ? 'Lösch' : 'Zurück';
  }

  function renderInbox() {
    if (state.messages.inbox.length === 0) {
      screenBody.innerHTML = `<div class="menu-title">Empfangen</div><div class="center-text"><div>Keine Nachrichten</div></div>`;
      softLeft.textContent = '';
      softRight.textContent = 'Zurück';
      return;
    }
    let html = '<div class="menu-title">Empfangene Nachr.</div><ul class="menu-list">';
    state.messages.inbox.forEach((m, i) => {
      const cls = i === state.listIndex ? 'menu-item active' : 'menu-item';
      html += `<li class="${cls}">${escapeHtml(m.from)}</li>`;
    });
    html += '</ul>';
    screenBody.innerHTML = html;
    softLeft.textContent = 'Lesen';
    softRight.textContent = 'Zurück';
  }

  function renderSent() {
    if (state.messages.sent.length === 0) {
      screenBody.innerHTML = `<div class="menu-title">Gesendet</div><div class="center-text"><div>Keine gesendeten<br>Nachrichten</div></div>`;
      softLeft.textContent = '';
      softRight.textContent = 'Zurück';
      return;
    }
    let html = '<div class="menu-title">Gesendete Nachr.</div><ul class="sms-stream">';
    state.messages.sent.forEach((m, i) => {
      const cls = i === state.listIndex ? 'sms-bubble active' : 'sms-bubble';
      html += `<li class="${cls}">
        <div class="sms-meta">an ${escapeHtml(m.to)} · ${escapeHtml(m.time)}</div>
        <div class="sms-text">${escapeHtml(m.text)}</div>
      </li>`;
    });
    html += '</ul>';
    screenBody.innerHTML = html;
    const active = screenBody.querySelector('.sms-bubble.active');
    if (active) active.scrollIntoView({ block: 'nearest' });
    softLeft.textContent = 'Lesen';
    softRight.textContent = 'Zurück';
  }

  function renderDrafts() {
    if (state.messages.drafts.length === 0) {
      screenBody.innerHTML = `<div class="menu-title">Entwürfe</div><div class="center-text"><div>Keine Entwürfe</div></div>`;
      softLeft.textContent = '';
      softRight.textContent = 'Zurück';
      return;
    }
    let html = '<div class="menu-title">Entwürfe</div><ul class="menu-list">';
    state.messages.drafts.forEach((m, i) => {
      const cls = i === state.listIndex ? 'menu-item active' : 'menu-item';
      const preview = m.text.slice(0, 12);
      html += `<li class="${cls}">${escapeHtml(preview)}…</li>`;
    });
    html += '</ul>';
    screenBody.innerHTML = html;
    softLeft.textContent = 'Lesen';
    softRight.textContent = 'Zurück';
  }

  function renderSmsDetail() {
    const m = state.currentMessage;
    if (!m) return goIdle();
    if (m.deleted) {
      screenBody.innerHTML = `
        <div class="menu-title">Nachricht</div>
        <div class="center-text">
          <div style="font-size:14px;">⌫</div>
          <div>Diese Nachricht<br>wurde gelöscht.</div>
        </div>
      `;
      softLeft.textContent = '';
      softRight.textContent = 'Zurück';
      return;
    }
    screenBody.innerHTML = `
      <div class="menu-title">${escapeHtml(m.from || m.to || '')}</div>
      <div style="font-size:10px;opacity:0.7;text-align:center;">${m.time || ''}</div>
      <div style="font-size:11px;padding:4px 2px;line-height:1.4;">${escapeHtml(m.text)}</div>
    `;
    softLeft.textContent = m.from ? 'Antw.' : '';
    softRight.textContent = 'Zurück';
  }

  // --- Call log ---
  function renderCallLog() {
    const filtered = filterCallLog(state.currentMenu);
    if (filtered.length === 0) {
      screenBody.innerHTML = `<div class="menu-title">${callLogTitle()}</div><div class="center-text"><div>Keine Einträge</div></div>`;
      softLeft.textContent = '';
      softRight.textContent = 'Zurück';
      return;
    }
    let html = `<div class="menu-title">${callLogTitle()}</div><ul class="menu-list">`;
    filtered.forEach((c, i) => {
      const cls = i === state.listIndex ? 'menu-item active' : 'menu-item';
      const icon = c.type === 'missed' ? '✗' : c.type === 'in' ? '↓' : '↑';
      html += `<li class="${cls}">${icon} ${escapeHtml(c.name || c.number)}</li>`;
    });
    html += '</ul>';
    if (filtered[state.listIndex]) {
      html += `<div style="font-size:9px;text-align:center;margin-top:2px;opacity:0.7;">${filtered[state.listIndex].time}</div>`;
    }
    screenBody.innerHTML = html;
    softLeft.textContent = 'Anrufen';
    softRight.textContent = 'Zurück';
  }

  function callLogTitle() {
    return {
      'cl-missed': 'Verpasst',
      'cl-in': 'Eingegangen',
      'cl-out': 'Gewählt',
      'cl-all': 'Alle Anrufe'
    }[state.callFilter] || 'Anrufliste';
  }

  function filterCallLog(_) {
    const f = state.callFilter;
    if (f === 'cl-missed') return state.callHistory.filter(c => c.type === 'missed');
    if (f === 'cl-in') return state.callHistory.filter(c => c.type === 'in');
    if (f === 'cl-out') return state.callHistory.filter(c => c.type === 'out');
    return state.callHistory;
  }

  // --- Phonebook ---
  function renderPhonebook() {
    if (state.contacts.length === 0) {
      screenBody.innerHTML = `<div class="menu-title">Telefonbuch</div><div class="center-text"><div>Leer</div></div>`;
      softLeft.textContent = '';
      softRight.textContent = 'Zurück';
      return;
    }
    let html = '<div class="menu-title">Telefonbuch</div><ul class="menu-list">';
    state.contacts.forEach((c, i) => {
      const cls = i === state.listIndex ? 'menu-item active' : 'menu-item';
      html += `<li class="${cls}">${escapeHtml(c.name)}</li>`;
    });
    html += '</ul>';
    screenBody.innerHTML = html;
    softLeft.textContent = 'Details';
    softRight.textContent = 'Zurück';
  }

  function renderPhonebookDetail() {
    const c = state.contacts[state.listIndex];
    if (!c) return goIdle();
    screenBody.innerHTML = `
      <div class="menu-title">${escapeHtml(c.name)}</div>
      <div style="text-align:center;font-size:14px;margin-top:18px;font-family:'Courier New',monospace;">
        ${escapeHtml(c.number)}
      </div>
      <div style="text-align:center;font-size:9px;margin-top:14px;opacity:0.7;">
        Grüne Taste = Anrufen
      </div>
    `;
    softLeft.textContent = 'Anruf';
    softRight.textContent = 'Zurück';
  }

  function renderNewContactName() {
    screenBody.innerHTML = `
      <div class="menu-title">Name eingeben</div>
      <div class="input-line">${escapeHtml(state.input)}<span class="cursor"></span></div>
      <div style="text-align:center;font-size:9px;margin-top:8px;opacity:0.7;">Buchstaben über Ziffern</div>
    `;
    softLeft.textContent = 'OK';
    softRight.textContent = 'Lösch';
  }

  function renderNewContactNumber() {
    screenBody.innerHTML = `
      <div class="menu-title">Nummer für<br>${escapeHtml(state.newContactName)}</div>
      <div class="input-line" style="font-size:14px;text-align:center;">${state.input}<span class="cursor"></span></div>
    `;
    softLeft.textContent = 'Sichern';
    softRight.textContent = 'Lösch';
  }

  // --- Calendar ---
  function renderCalendarMonth() {
    const cur = state.calendar.cursor;
    const year = cur.getFullYear();
    const month = cur.getMonth();
    const today = new Date();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    // Monday-based: getDay returns 0=Sunday
    let startCol = firstDay.getDay() - 1;
    if (startCol < 0) startCol = 6;

    let html = `<div class="menu-title">${MONTHS[month]} ${year}</div>`;
    html += '<div class="cal-grid">';
    WEEKDAYS_SHORT.forEach(d => {
      html += `<div class="cal-cell cal-head">${d}</div>`;
    });
    for (let i = 0; i < startCol; i++) {
      html += '<div class="cal-cell"></div>';
    }
    for (let d = 1; d <= daysInMonth; d++) {
      let cls = 'cal-cell';
      const dateKey = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const hasEvent = state.calendarEvents[dateKey] && state.calendarEvents[dateKey].length > 0;
      const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;
      const isCursor = cur.getDate() === d;
      if (hasEvent) cls += ' has-event';
      if (isToday) cls += ' today';
      if (isCursor) cls += ' cursor-day';
      html += `<div class="${cls}">${d}</div>`;
    }
    html += '</div>';
    const dateKey = `${year}-${String(month+1).padStart(2,'0')}-${String(cur.getDate()).padStart(2,'0')}`;
    const events = state.calendarEvents[dateKey] || [];
    if (events.length > 0) {
      html += `<div style="font-size:9px;text-align:center;margin-top:2px;opacity:0.85;">${events.length} Termin${events.length>1?'e':''}</div>`;
    }
    screenBody.innerHTML = html;
    softLeft.textContent = 'Tag';
    softRight.textContent = 'Zurück';
  }

  function renderCalendarDay() {
    const cur = state.calendar.cursor;
    const dateKey = `${cur.getFullYear()}-${String(cur.getMonth()+1).padStart(2,'0')}-${String(cur.getDate()).padStart(2,'0')}`;
    const events = state.calendarEvents[dateKey] || [];
    const weekday = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'][cur.getDay()];
    let html = `<div class="menu-title">${weekday}<br>${cur.getDate()}. ${MONTHS[cur.getMonth()]}</div>`;
    if (events.length === 0) {
      html += `<div class="center-text" style="height:auto;padding:14px 0;"><div>Keine Termine</div></div>`;
    } else {
      html += '<ul class="menu-list">';
      events.forEach(e => {
        html += `<li class="menu-item">• ${escapeHtml(e)}</li>`;
      });
      html += '</ul>';
    }
    screenBody.innerHTML = html;
    softLeft.textContent = 'Neu';
    softRight.textContent = 'Zurück';
  }

  // --- Settings ---
  function renderRingtoneSetting() {
    let html = '<div class="menu-title">Klingelton</div><ul class="menu-list">';
    RINGTONES.forEach((r, i) => {
      const cls = i === state.detailIndex ? 'menu-item active' : 'menu-item';
      const mark = r === state.settings.ringtone ? '✓' : ' ';
      html += `<li class="${cls}">${mark} ${r}</li>`;
    });
    html += '</ul>';
    screenBody.innerHTML = html;
    softLeft.textContent = 'Wählen';
    softRight.textContent = 'Zurück';
  }

  function renderVolumeSetting() {
    const bars = '█'.repeat(state.settings.volume) + '░'.repeat(5 - state.settings.volume);
    screenBody.innerHTML = `
      <div class="menu-title">Lautstärke</div>
      <div class="center-text">
        <div style="font-size:18px;letter-spacing:2px;">${bars}</div>
        <div>Stufe ${state.settings.volume}/5</div>
        <div style="font-size:9px;opacity:0.7;">◄ leiser  ► lauter</div>
      </div>
    `;
    softLeft.textContent = 'OK';
    softRight.textContent = 'Zurück';
  }

  function renderLanguageSetting() {
    let html = '<div class="menu-title">Sprache</div><ul class="menu-list">';
    LANGUAGES.forEach((l, i) => {
      const cls = i === state.detailIndex ? 'menu-item active' : 'menu-item';
      const mark = l === state.settings.language ? '✓' : ' ';
      html += `<li class="${cls}">${mark} ${l}</li>`;
    });
    html += '</ul>';
    screenBody.innerHTML = html;
    softLeft.textContent = 'Wählen';
    softRight.textContent = 'Zurück';
  }

  function renderLightSetting() {
    let html = '<div class="menu-title">Beleuchtung</div><ul class="menu-list">';
    LIGHT_MODES.forEach((l, i) => {
      const cls = i === state.detailIndex ? 'menu-item active' : 'menu-item';
      const mark = l === state.settings.backlight ? '✓' : ' ';
      html += `<li class="${cls}">${mark} ${l}</li>`;
    });
    html += '</ul>';
    screenBody.innerHTML = html;
    softLeft.textContent = 'Wählen';
    softRight.textContent = 'Zurück';
  }

  function renderInfo() {
    screenBody.innerHTML = `
      <div class="menu-title">Telefon-Info</div>
      <div style="font-size:10px;line-height:1.6;padding:4px;">
        Modell: Nokia 3210<br>
        Typ: NHM-3<br>
        Software: V 5.31<br>
        IMEI: 351234..<br>
        Akku: ████░ 80%<br>
        <br>
        © 1999 Nokia
      </div>
    `;
    softLeft.textContent = '';
    softRight.textContent = 'Zurück';
  }

  // --- Dialer / Call ---
  function renderDialer() {
    screenBody.innerHTML = `
      <div class="menu-title">Nummer wählen</div>
      <div class="input-line" style="font-size:16px;text-align:center;">
        ${state.input || ''}<span class="cursor"></span>
      </div>
    `;
    softLeft.textContent = 'Anruf';
    softRight.textContent = state.input.length > 0 ? 'Lösch' : 'Zurück';
  }

  function renderCallIncoming() {
    phone.classList.add('shake');
    const caller = state.callTarget || 'Mama';
    screenBody.innerHTML = `
      <div class="center-text ringing">
        <div style="font-size:11px;">Anruf von</div>
        <div style="font-size:14px;font-weight:bold;">${escapeHtml(caller)}</div>
        <div style="font-size:10px;">📞 ♪ ♪ ♪</div>
      </div>
    `;
    softLeft.textContent = 'Annehm.';
    softRight.textContent = 'Ablehn.';
  }

  function renderCallActive() {
    const mins = String(Math.floor(state.callSeconds / 60)).padStart(2, '0');
    const secs = String(state.callSeconds % 60).padStart(2, '0');
    screenBody.innerHTML = `
      <div class="center-text">
        <div style="font-size:11px;">${state.callDirection === 'in' ? 'Verbunden' : 'Ruft an...'}</div>
        <div style="font-size:14px;font-weight:bold;">${escapeHtml(state.callTarget || 'Unbekannt')}</div>
        <div class="big-clock" style="font-size:18px;">${mins}:${secs}</div>
      </div>
    `;
    softLeft.textContent = 'Stumm';
    softRight.textContent = 'Auflegen';
  }

  function renderMessage() {
    screenBody.innerHTML = `
      <div class="center-text">
        <div style="font-size:12px;white-space:pre-line;">${state.messageText}</div>
      </div>
    `;
    softLeft.textContent = '';
    softRight.textContent = 'OK';
  }

  // === Input handling ===
  function handleKey(key) {
    flashKey(key);

    if (state.view === 'call-incoming') {
      if (key === 'call' || key === 'soft-left') return acceptCall();
      if (key === 'end' || key === 'soft-right') return rejectCall();
      return;
    }

    if (state.view === 'call-active') {
      if (key === 'end' || key === 'soft-right') return endCall();
      return;
    }

    if (state.view === 'idle') {
      if (key === 'soft-left') return openMenu();
      if (key === 'soft-right') return openPhonebook();
      if (key === 'call') {
        if (state.callHistory.length > 0) {
          state.input = state.callHistory[0].number;
          state.view = 'dialer';
          return render();
        }
        return openDialer();
      }
      if (/^[0-9*#]$/.test(key)) {
        state.input = key;
        state.view = 'dialer';
        return render();
      }
      return;
    }

    if (state.view === 'menu') {
      // 2x2 Grid Navigation: 0=Telefon 1=Nachrichten 2=Kalender 3=Einstellungen
      if (key === 'up' || key === 'down') { state.menuIndex = (state.menuIndex + 2) % 4; return render(); }
      if (key === '4' || key === 'left') { state.menuIndex = (state.menuIndex + 3) % 4; return render(); }
      if (key === '6' || key === 'right') { state.menuIndex = (state.menuIndex + 1) % 4; return render(); }
      if (key === 'soft-left' || key === 'call') return selectMenuItem();
      if (key === 'soft-right' || key === 'end') return goIdle();
      return;
    }

    if (state.view === 'submenu') {
      const sub = SUBMENUS[state.currentMenu] || [];
      if (key === 'up') { state.submenuIndex = (state.submenuIndex - 1 + sub.length) % sub.length; return render(); }
      if (key === 'down') { state.submenuIndex = (state.submenuIndex + 1) % sub.length; return render(); }
      if (key === 'soft-left' || key === 'call') return selectSubmenuItem();
      if (key === 'soft-right') { state.view = 'menu'; return render(); }
      if (key === 'end') return goIdle();
      return;
    }

    // SMS compose
    if (state.view === 'sms-new') {
      if (/^[0-9]$/.test(key)) return multiTap(key);
      if (key === '*') { state.smsText += ' '; return render(); }
      if (key === '#') { state.smsText += '\n'; return render(); }
      if (key === 'soft-right') {
        if (state.smsText.length > 0) state.smsText = state.smsText.slice(0, -1);
        else { state.view = 'submenu'; state.currentMenu = 'messages'; }
        return render();
      }
      if (key === 'soft-left' || key === 'call') {
        if (state.smsText.trim().length > 0) {
          state.messages.sent.unshift({ to: 'Empfänger', text: state.smsText, time: 'Jetzt' });
          state.messageText = 'Nachricht\ngesendet ✓';
          state.smsText = '';
          state.previousView = 'submenu';
          state.currentMenu = 'messages';
          state.view = 'message';
          return render();
        }
      }
      if (key === 'end') return goIdle();
      return;
    }

    // Inbox / Sent / Drafts lists
    if (state.view === 'sms-inbox' || state.view === 'sms-sent' || state.view === 'sms-drafts') {
      const list = state.view === 'sms-inbox' ? state.messages.inbox
                  : state.view === 'sms-sent' ? state.messages.sent
                  : state.messages.drafts;
      if (list.length === 0) {
        if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'messages'; return render(); }
        return;
      }
      if (key === 'up') { state.listIndex = (state.listIndex - 1 + list.length) % list.length; return render(); }
      if (key === 'down') { state.listIndex = (state.listIndex + 1) % list.length; return render(); }
      if (key === 'soft-left' || key === 'call') {
        const msg = list[state.listIndex];
        if (state.view === 'sms-inbox') msg.read = true;
        state.currentMessage = msg;
        state.previousView = state.view;
        state.view = 'sms-detail';
        return render();
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'messages'; return render(); }
      return;
    }

    if (state.view === 'sms-detail') {
      if (key === 'soft-left' && state.currentMessage.from && !state.currentMessage.deleted) {
        state.smsText = '';
        state.view = 'sms-new';
        return render();
      }
      if (key === 'soft-right' || key === 'end') {
        state.view = state.previousView || 'sms-inbox';
        return render();
      }
      return;
    }

    // Call log
    if (state.view === 'calllog-list') {
      const filtered = filterCallLog();
      if (filtered.length === 0) {
        if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'calllog'; return render(); }
        return;
      }
      if (key === 'up') { state.listIndex = (state.listIndex - 1 + filtered.length) % filtered.length; return render(); }
      if (key === 'down') { state.listIndex = (state.listIndex + 1) % filtered.length; return render(); }
      if (key === 'soft-left' || key === 'call') {
        const c = filtered[state.listIndex];
        startOutgoingCall(c.name || c.number, c.number);
        return;
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'calllog'; return render(); }
      return;
    }

    // Phonebook
    if (state.view === 'phonebook-list') {
      if (state.contacts.length === 0) {
        if (key === 'soft-right' || key === 'end') return goIdle();
        return;
      }
      if (key === 'up') { state.listIndex = (state.listIndex - 1 + state.contacts.length) % state.contacts.length; return render(); }
      if (key === 'down') { state.listIndex = (state.listIndex + 1) % state.contacts.length; return render(); }
      if (key === 'soft-left') { state.view = 'phonebook-detail'; return render(); }
      if (key === 'call') {
        const c = state.contacts[state.listIndex];
        startOutgoingCall(c.name, c.number);
        return;
      }
      if (key === 'soft-right' || key === 'end') return goIdle();
      return;
    }

    if (state.view === 'phonebook-detail') {
      if (key === 'call' || key === 'soft-left') {
        const c = state.contacts[state.listIndex];
        startOutgoingCall(c.name, c.number);
        return;
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'phonebook-list'; return render(); }
      return;
    }

    if (state.view === 'phonebook-new-name') {
      if (/^[0-9]$/.test(key)) return multiTapInput(key);
      if (key === 'soft-right') {
        if (state.input.length > 0) state.input = state.input.slice(0, -1);
        else { state.view = 'submenu'; state.currentMenu = 'phonebook'; }
        return render();
      }
      if (key === 'soft-left' || key === 'call') {
        if (state.input.trim().length > 0) {
          state.newContactName = state.input.trim();
          state.input = '';
          state.view = 'phonebook-new-number';
          return render();
        }
      }
      if (key === 'end') return goIdle();
      return;
    }

    if (state.view === 'phonebook-new-number') {
      if (/^[0-9*#]$/.test(key)) { state.input += key; return render(); }
      if (key === 'soft-right') {
        if (state.input.length > 0) state.input = state.input.slice(0, -1);
        else { state.view = 'phonebook-new-name'; state.input = state.newContactName; }
        return render();
      }
      if (key === 'soft-left' || key === 'call') {
        if (state.input.length > 0) {
          state.contacts.push({ name: state.newContactName, number: state.input });
          state.contacts.sort((a, b) => a.name.localeCompare(b.name));
          state.messageText = `Kontakt\n${state.newContactName}\ngespeichert ✓`;
          state.input = '';
          state.previousView = 'submenu';
          state.currentMenu = 'phonebook';
          state.view = 'message';
          return render();
        }
      }
      if (key === 'end') return goIdle();
      return;
    }

    // Calendar
    if (state.view === 'calendar-month') {
      const cur = state.calendar.cursor;
      if (key === 'up') {
        const d = new Date(cur);
        d.setDate(d.getDate() - 7);
        state.calendar.cursor = d;
        return render();
      }
      if (key === 'down') {
        const d = new Date(cur);
        d.setDate(d.getDate() + 7);
        state.calendar.cursor = d;
        return render();
      }
      if (key === '4' || key === 'left') {
        const d = new Date(cur);
        d.setDate(d.getDate() - 1);
        state.calendar.cursor = d;
        return render();
      }
      if (key === '6' || key === 'right') {
        const d = new Date(cur);
        d.setDate(d.getDate() + 1);
        state.calendar.cursor = d;
        return render();
      }
      if (key === '*') {
        const d = new Date(cur);
        d.setMonth(d.getMonth() - 1);
        state.calendar.cursor = d;
        return render();
      }
      if (key === '#') {
        const d = new Date(cur);
        d.setMonth(d.getMonth() + 1);
        state.calendar.cursor = d;
        return render();
      }
      if (key === 'soft-left' || key === 'call') {
        state.view = 'calendar-day';
        return render();
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'calendar'; return render(); }
      return;
    }

    if (state.view === 'calendar-day') {
      if (key === 'up' || key === '4' || key === 'left') {
        const d = new Date(state.calendar.cursor);
        d.setDate(d.getDate() - 1);
        state.calendar.cursor = d;
        return render();
      }
      if (key === 'down' || key === '6' || key === 'right') {
        const d = new Date(state.calendar.cursor);
        d.setDate(d.getDate() + 1);
        state.calendar.cursor = d;
        return render();
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'calendar-month'; return render(); }
      if (key === 'soft-left') {
        state.messageText = 'Termin-Eingabe\nbald verfügbar';
        state.previousView = 'calendar-day';
        state.view = 'message';
        return render();
      }
      return;
    }

    // Settings details
    if (state.view === 'settings-ringtone') {
      if (key === 'up') { state.detailIndex = (state.detailIndex - 1 + RINGTONES.length) % RINGTONES.length; return render(); }
      if (key === 'down') { state.detailIndex = (state.detailIndex + 1) % RINGTONES.length; return render(); }
      if (key === 'soft-left' || key === 'call') {
        state.settings.ringtone = RINGTONES[state.detailIndex];
        state.messageText = `Klingelton:\n${state.settings.ringtone} ✓`;
        state.previousView = 'submenu';
        state.currentMenu = 'settings';
        state.view = 'message';
        return render();
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'settings'; return render(); }
      return;
    }

    if (state.view === 'settings-volume') {
      if (key === '4' || key === 'left' || key === 'down') {
        state.settings.volume = Math.max(0, state.settings.volume - 1);
        return render();
      }
      if (key === '6' || key === 'right' || key === 'up') {
        state.settings.volume = Math.min(5, state.settings.volume + 1);
        return render();
      }
      if (key === 'soft-left' || key === 'call') {
        state.messageText = `Lautstärke:\nStufe ${state.settings.volume} ✓`;
        state.previousView = 'submenu';
        state.currentMenu = 'settings';
        state.view = 'message';
        return render();
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'settings'; return render(); }
      return;
    }

    if (state.view === 'settings-language') {
      if (key === 'up') { state.detailIndex = (state.detailIndex - 1 + LANGUAGES.length) % LANGUAGES.length; return render(); }
      if (key === 'down') { state.detailIndex = (state.detailIndex + 1) % LANGUAGES.length; return render(); }
      if (key === 'soft-left' || key === 'call') {
        state.settings.language = LANGUAGES[state.detailIndex];
        state.messageText = `Sprache:\n${state.settings.language} ✓`;
        state.previousView = 'submenu';
        state.currentMenu = 'settings';
        state.view = 'message';
        return render();
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'settings'; return render(); }
      return;
    }

    if (state.view === 'settings-light') {
      if (key === 'up') { state.detailIndex = (state.detailIndex - 1 + LIGHT_MODES.length) % LIGHT_MODES.length; return render(); }
      if (key === 'down') { state.detailIndex = (state.detailIndex + 1) % LIGHT_MODES.length; return render(); }
      if (key === 'soft-left' || key === 'call') {
        state.settings.backlight = LIGHT_MODES[state.detailIndex];
        state.messageText = `Beleuchtung:\n${state.settings.backlight} ✓`;
        state.previousView = 'submenu';
        state.currentMenu = 'settings';
        state.view = 'message';
        return render();
      }
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'settings'; return render(); }
      return;
    }

    if (state.view === 'settings-info') {
      if (key === 'soft-right' || key === 'end') { state.view = 'submenu'; state.currentMenu = 'settings'; return render(); }
      return;
    }

    if (state.view === 'dialer') {
      if (/^[0-9*#]$/.test(key)) { state.input += key; return render(); }
      if (key === 'soft-right') {
        if (state.input.length > 0) state.input = state.input.slice(0, -1);
        else return goIdle();
        return render();
      }
      if (key === 'soft-left' || key === 'call') {
        if (state.input.length > 0) {
          const contact = state.contacts.find(c => c.number === state.input);
          startOutgoingCall(contact ? contact.name : state.input, state.input);
        }
        return;
      }
      if (key === 'end') return goIdle();
      return;
    }

    if (state.view === 'message') {
      if (key === 'soft-right' || key === 'end' || key === 'soft-left') {
        if (state.previousView) {
          state.view = state.previousView;
          state.previousView = null;
          return render();
        }
        return goIdle();
      }
      return;
    }
  }

  function multiTap(digit) {
    const chars = MULTITAP[digit];
    if (!chars) return;
    const now = Date.now();
    if (state.lastKey === digit && now - state.lastKeyTime < 1200) {
      state.multiTapIndex = (state.multiTapIndex + 1) % chars.length;
      state.smsText = state.smsText.slice(0, -1) + chars[state.multiTapIndex];
    } else {
      state.multiTapIndex = 0;
      state.smsText += chars[0];
    }
    state.lastKey = digit;
    state.lastKeyTime = now;
    render();
  }

  function multiTapInput(digit) {
    const chars = MULTITAP[digit];
    if (!chars) return;
    const now = Date.now();
    if (state.lastKey === digit && now - state.lastKeyTime < 1200) {
      state.multiTapIndex = (state.multiTapIndex + 1) % chars.length;
      state.input = state.input.slice(0, -1) + chars[state.multiTapIndex];
    } else {
      state.multiTapIndex = 0;
      state.input += chars[0];
    }
    state.lastKey = digit;
    state.lastKeyTime = now;
    render();
  }

  function openMenu() { state.view = 'menu'; state.menuIndex = 0; render(); }
  function openPhonebook() { state.view = 'phonebook-list'; state.listIndex = 0; render(); }
  function openDialer() { state.view = 'dialer'; state.input = ''; render(); }

  function goIdle() {
    state.view = 'idle';
    state.input = '';
    state.smsText = '';
    state.listIndex = 0;
    state.detailIndex = 0;
    phone.classList.remove('shake');
    if (state.callTimer) { clearInterval(state.callTimer); state.callTimer = null; }
    render();
  }

  function selectMenuItem() {
    const item = MAIN_MENU[state.menuIndex];
    if (item.locked) {
      // Gesperrt — nichts tun
      return;
    }
    state.currentMenu = item.id;
    state.submenuIndex = 0;
    state.view = 'submenu';
    render();
  }

  function selectSubmenuItem() {
    const sub = SUBMENUS[state.currentMenu];
    const item = sub[state.submenuIndex];

    // Messages
    if (item.id === 'sms-new') { state.view = 'sms-new'; state.smsText = ''; return render(); }
    if (item.id === 'sms-inbox') { state.view = 'sms-inbox'; state.listIndex = 0; return render(); }
    if (item.id === 'sms-sent') { state.view = 'sms-sent'; state.listIndex = 0; return render(); }

    // Call log
    if (item.id.startsWith('cl-')) {
      if (item.id === 'cl-clear') {
        state.callHistory = [];
        state.messageText = 'Liste\ngelöscht ✓';
        state.previousView = 'submenu';
        state.view = 'message';
        return render();
      }
      state.callFilter = item.id;
      state.view = 'calllog-list';
      state.listIndex = 0;
      return render();
    }

    // Phonebook
    if (item.id === 'pb-list') { state.view = 'phonebook-list'; state.listIndex = 0; return render(); }
    if (item.id === 'pb-new') { state.view = 'phonebook-new-name'; state.input = ''; return render(); }
    if (item.id === 'pb-search') {
      state.messageText = 'Suche:\nNamen über\nTasten eingeben\n(bald verfügbar)';
      state.previousView = 'submenu';
      state.view = 'message';
      return render();
    }

    // Calendar
    if (item.id === 'cal-month') { state.view = 'calendar-month'; return render(); }
    if (item.id === 'cal-today') {
      state.calendar.cursor = new Date();
      state.view = 'calendar-day';
      return render();
    }
    if (item.id === 'cal-new') {
      state.messageText = 'Termin-Eingabe\nbald verfügbar';
      state.previousView = 'submenu';
      state.view = 'message';
      return render();
    }

    // Settings
    if (item.id === 'set-ring') {
      state.detailIndex = Math.max(0, RINGTONES.indexOf(state.settings.ringtone));
      state.view = 'settings-ringtone';
      return render();
    }
    if (item.id === 'set-vol') { state.view = 'settings-volume'; return render(); }
    if (item.id === 'set-lang') {
      state.detailIndex = Math.max(0, LANGUAGES.indexOf(state.settings.language));
      state.view = 'settings-language';
      return render();
    }
    if (item.id === 'set-light') {
      state.detailIndex = Math.max(0, LIGHT_MODES.indexOf(state.settings.backlight));
      state.view = 'settings-light';
      return render();
    }
    if (item.id === 'set-vibrate') {
      state.settings.vibrate = !state.settings.vibrate;
      state.messageText = `Vibration:\n${state.settings.vibrate ? 'An ✓' : 'Aus'}`;
      state.previousView = 'submenu';
      state.view = 'message';
      return render();
    }
    if (item.id === 'set-tone') {
      state.settings.keypadTone = !state.settings.keypadTone;
      state.messageText = `Tastentöne:\n${state.settings.keypadTone ? 'An ✓' : 'Aus'}`;
      state.previousView = 'submenu';
      state.view = 'message';
      return render();
    }
    if (item.id === 'set-info') { state.view = 'settings-info'; return render(); }
  }

  function startOutgoingCall(name, number) {
    state.callTarget = name;
    state.callDirection = 'out';
    state.view = 'call-active';
    state.callSeconds = 0;
    const now = new Date();
    const timeStr = `Heute ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    state.callHistory.unshift({ type: 'out', name, number: number || '', time: timeStr });
    render();
    state.callTimer = setInterval(() => {
      state.callSeconds++;
      if (state.view === 'call-active') render();
    }, 1000);
  }

  function triggerIncomingCall() {
    const callers = ['Mama', 'Felix', 'Hidden Games', 'Unbekannt'];
    state.callTarget = callers[Math.floor(Math.random() * callers.length)];
    state.callDirection = 'in';
    state.view = 'call-incoming';
    render();
  }

  function acceptCall() {
    phone.classList.remove('shake');
    state.callDirection = 'in';
    state.view = 'call-active';
    state.callSeconds = 0;
    const now = new Date();
    const timeStr = `Heute ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const contact = state.contacts.find(c => c.name === state.callTarget);
    state.callHistory.unshift({ type: 'in', name: state.callTarget, number: contact ? contact.number : '', time: timeStr });
    render();
    state.callTimer = setInterval(() => {
      state.callSeconds++;
      if (state.view === 'call-active') render();
    }, 1000);
  }

  function rejectCall() {
    phone.classList.remove('shake');
    const now = new Date();
    const timeStr = `Heute ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const contact = state.contacts.find(c => c.name === state.callTarget);
    state.callHistory.unshift({ type: 'missed', name: state.callTarget, number: contact ? contact.number : '', time: timeStr });
    goIdle();
  }

  function endCall() {
    phone.classList.remove('shake');
    if (state.callTimer) { clearInterval(state.callTimer); state.callTimer = null; }
    goIdle();
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function flashKey(key) {
    const btn = document.querySelector(`.key[data-key="${cssEscape(key)}"]`);
    if (!btn) return;
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 100);
  }

  function cssEscape(s) {
    return String(s).replace(/[#*]/g, c => '\\' + c);
  }

  // === Wire up clicks ===
  document.querySelectorAll('.key').forEach(btn => {
    btn.addEventListener('click', () => handleKey(btn.dataset.key));
  });

  // === Keyboard ===
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const map = {
      'ArrowUp': 'up',
      'ArrowDown': 'down',
      'ArrowLeft': 'left',
      'ArrowRight': 'right',
      'Enter': 'soft-left',
      'Escape': 'soft-right',
      'Backspace': 'soft-right',
      ' ': 'call'
    };
    if (map[e.key]) { e.preventDefault(); handleKey(map[e.key]); return; }
    if (/^[0-9*#]$/.test(e.key)) handleKey(e.key);
  });

  // === Update clock ===
  setInterval(() => {
    if (state.view === 'idle') render();
  }, 30000);

  // === Random incoming call ===
  let idleTimer = 0;
  setInterval(() => {
    if (state.view === 'idle') {
      idleTimer++;
      if (idleTimer === 90) {
        idleTimer = 0;
        triggerIncomingCall();
      }
    } else {
      idleTimer = 0;
    }
  }, 1000);

  render();
})();
