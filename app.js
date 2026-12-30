(() => {
  const root = document.documentElement;
  const body = document.body;
  const isMember = body.dataset.portal === 'member';
  const sidebar = document.querySelector('.sidebar');
  const mobileButton = document.querySelector('.mobile-menu-btn');
  const sidebarOverlay = document.querySelector('.sidebar-overlay');
  let memberState = null;
  let codexConnected = false;
  let activeRequest = null;
  let lastQuestion = '';

  function ensureMemberUi() {
    if (!isMember) return;
    const main = document.querySelector('#main-content');
    if (main && !document.querySelector('[data-member-auth-gate]')) {
      const gate = document.createElement('div');
      gate.className = 'member-auth-gate'; gate.dataset.memberAuthGate = '';
      gate.setAttribute('role', 'status'); gate.setAttribute('aria-live', 'polite');
      gate.innerHTML = '<div><span class="auth-spinner" aria-hidden="true"></span><strong>Biztonságos ügyfélmunkamenet ellenőrzése</strong><p data-member-auth-message>A saját Longevity-rekordjaid betöltése folyamatban van.</p><a href="/belepes" hidden data-member-login>Bejelentkezés</a></div>';
      main.prepend(gate);
    }
    const home = document.querySelector('[data-screen="member-home"]');
    const title = home?.querySelector('.page-title h1');
    if (title) title.innerHTML = 'Jó reggelt, <span data-member-first-name>ügyfelünk</span>!';
    const program = home?.querySelector('.info-box.box-accent');
    if (program) {
      program.querySelector('h2')?.setAttribute('data-current-program', '');
      program.querySelector(':scope > p')?.setAttribute('data-current-program-copy', '');
      const meta = program.querySelector('.progress-meta');
      meta?.querySelector('span')?.setAttribute('data-program-day', '');
      meta?.querySelector('strong')?.setAttribute('data-program-percent', '');
      program.querySelector('.progress-bar span')?.setAttribute('data-program-progress', '');
    }
    const weekly = document.querySelector('[data-persist-key^="week-"]')?.closest('.info-box');
    weekly?.setAttribute('data-weekly-steps', '');
    const questionInput = document.querySelector('[data-question-form] input');
    if (questionInput) questionInput.maxLength = 500;
    const summaryBox = document.querySelector('[data-prepare-summary]')?.closest('.info-box');
    const summaryLabel = summaryBox?.querySelector('[data-prepare-summary] .lj-btn-label');
    if (summaryLabel) summaryLabel.textContent = 'AI összefoglaló készítése';
    if (summaryBox && !summaryBox.querySelector('[data-consultation-ai-output]')) {
      const output = document.createElement('div'); output.className = 'consultation-ai-output'; output.dataset.consultationAiOutput = ''; output.hidden = true; output.setAttribute('aria-live', 'polite'); summaryBox.appendChild(output);
    }
    const messageList = document.querySelector('[data-chat-messages]');
    if (messageList) messageList.innerHTML = '<div class="message assistant"><p>A Folyamatasszisztens a saját, engedélyezett Longevity-rekordjaid alapján tud segíteni.</p><small>Egészségügyi döntést nem hoz</small></div>';
    if (messageList && !document.querySelector('[data-ai-connection]')) {
      const panel = document.createElement('section'); panel.className = 'ai-connection'; panel.dataset.aiConnection = ''; panel.setAttribute('aria-live', 'polite');
      panel.innerHTML = '<div><span class="connection-dot" data-ai-dot></span><strong>Codex</strong><small data-ai-status>Nincs csatlakoztatva</small></div><p data-ai-copy>Kapcsold össze a ChatGPT-fiókodat, és használd a saját Codex hozzáférésedet.</p><p class="privacy-state">AI-védelem: <strong>aktív</strong></p><div class="device-code" data-device-code hidden><span>Nyisd meg:</span><a data-device-url target="_blank" rel="noopener noreferrer"></a><span>Kód:</span><strong data-device-user-code></strong></div><button type="button" data-connect-codex>Codex csatlakoztatása</button><button type="button" data-disconnect-codex hidden>Kapcsolat bontása</button>';
      messageList.before(panel);
    }
    const composer = document.querySelector('[data-chat-form]');
    if (composer) {
      const input = composer.elements.question; if (input) { input.maxLength = 1200; input.disabled = true; }
      const submit = composer.querySelector('button[type="submit"]'); if (submit) submit.disabled = true;
      if (!composer.querySelector('.assistant-action-row')) {
        const actions = document.createElement('p'); actions.className = 'assistant-action-row';
        actions.innerHTML = '<button type="button" data-cancel-assistant hidden>Megszakítás</button><button type="button" data-retry-assistant hidden>Újrapróbálás</button>';
        composer.appendChild(actions);
      }
    }
  }
  ensureMemberUi();

  function setTheme(theme) {
    root.dataset.theme = theme;
    try { localStorage.setItem('lj-theme', theme); } catch (_) {}
    document.querySelectorAll('[data-theme-set]').forEach((button) => button.classList.toggle('active', button.dataset.themeSet === theme));
  }
  setTheme(root.dataset.theme || 'light');
  document.querySelectorAll('[data-theme-set]').forEach((button) => button.addEventListener('click', () => setTheme(button.dataset.themeSet)));

  function closeMobileMenu() {
    if (!sidebar || !mobileButton || !sidebarOverlay) return;
    sidebar.classList.remove('open');
    mobileButton.setAttribute('aria-expanded', 'false');
    sidebarOverlay.hidden = true;
  }
  mobileButton?.addEventListener('click', () => {
    const open = !sidebar.classList.contains('open');
    sidebar.classList.toggle('open', open);
    mobileButton.setAttribute('aria-expanded', String(open));
    sidebarOverlay.hidden = !open;
  });
  sidebarOverlay?.addEventListener('click', closeMobileMenu);

  function showScreen(name, scroll = true) {
    const target = document.querySelector(`[data-screen="${name}"]`);
    if (!target) return;
    document.querySelectorAll('.screen').forEach((screen) => screen.classList.toggle('active', screen === target));
    document.querySelectorAll('[data-nav-view]').forEach((item) => item.classList.toggle('active', item.dataset.navView === name));
    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
    closeMobileMenu();
  }
  document.querySelectorAll('button[data-nav-view]').forEach((button) => button.addEventListener('click', () => showScreen(button.dataset.navView)));

  if (body.dataset.product === 'application') {
    const legacyMode = new URLSearchParams(location.search).get('mode');
    if (isMember && legacyMode === 'clinic') location.replace('/projektek/longevity-journey-os/klinika');
    else showScreen(body.dataset.homeScreen || document.querySelector('.screen')?.dataset.screen, false);
  }

  document.querySelector('#member-search')?.addEventListener('input', (event) => {
    const query = event.target.value.toLocaleLowerCase('hu').trim();
    document.querySelectorAll('[data-member-table] tr').forEach((row) => { row.hidden = !row.textContent.toLocaleLowerCase('hu').includes(query); });
  });

  document.querySelectorAll('[data-timeline-filter]').forEach((button) => button.addEventListener('click', () => {
    const filter = button.dataset.timelineFilter;
    let visible = 0;
    document.querySelectorAll('[data-event-type]').forEach((event) => {
      event.hidden = filter !== 'all' && event.dataset.eventType !== filter;
      if (!event.hidden) visible += 1;
    });
    document.querySelectorAll('[data-timeline-filter]').forEach((item) => item.classList.toggle('active', item === button));
    const count = document.querySelector('[data-timeline-count]');
    if (count) count.textContent = `${visible} esemény látható`;
  }));

  async function api(path, options = {}) {
    const request = window.LongevityNative?.request;
    const response = request
      ? await request(path, options)
      : await fetch(path, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) throw Object.assign(new Error(data.error || 'A művelet most nem hajtható végre.'), { code: data.code || 'REQUEST_FAILED', status: response.status });
    return data;
  }

  function setAuthGate(message, { login = false, hide = false } = {}) {
    const gate = document.querySelector('[data-member-auth-gate]');
    if (!gate) return;
    gate.hidden = hide;
    const copy = gate.querySelector('[data-member-auth-message]');
    if (copy) copy.textContent = message;
    const link = gate.querySelector('[data-member-login]');
    if (link) { link.hidden = !login; link.href = `/belepes?next=${encodeURIComponent(location.pathname)}`; }
    const spinner = gate.querySelector('.auth-spinner');
    if (spinner) spinner.hidden = login;
  }

  function firstName(displayName) {
    const parts = String(displayName || '').trim().split(/\s+/);
    return parts.length > 1 ? parts.at(-1) : (parts[0] || 'ügyfelünk');
  }

  function renderProgram(state) {
    document.querySelectorAll('[data-member-first-name]').forEach((node) => { node.textContent = firstName(state.member?.display_name); });
    const journey = state.journey;
    const heading = document.querySelector('[data-current-program]');
    if (heading && journey) heading.lastChild.textContent = journey.name;
    const day = Number(journey?.current_day || 0);
    const duration = journey?.starts_on && journey?.ends_on ? Math.max(1, Math.round((new Date(journey.ends_on) - new Date(journey.starts_on)) / 86400000)) : 90;
    const percent = Math.max(0, Math.min(100, Math.round(day / duration * 100)));
    const dayNode = document.querySelector('[data-program-day]');
    const percentNode = document.querySelector('[data-program-percent]');
    const progress = document.querySelector('[data-program-progress]');
    const copy = document.querySelector('[data-current-program-copy]');
    if (dayNode) dayNode.textContent = `${day}. nap / ${duration}`;
    if (percentNode) percentNode.textContent = `${percent}%`;
    if (progress) progress.style.width = `${percent}%`;
    if (copy) copy.textContent = journey ? `A jóváhagyott programod ${day}. napján jársz.` : 'Jelenleg nincs aktív programod.';
  }

  const huDate = (value, options = { dateStyle: 'medium' }) => {
    if (!value) return 'Nincs dátum';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Nincs dátum' : new Intl.DateTimeFormat('hu-HU', options).format(date);
  };

  function metricLabel(row) {
    return row?.longevity_measurement_definitions?.display_name || row?.longevity_measurement_definitions?.canonical_name || 'Mérési érték';
  }

  function metricValue(row) {
    const value = row?.normalized_value ?? row?.original_numeric_value ?? row?.original_text_value;
    const unit = row?.normalized_unit || row?.original_unit || '';
    return value == null ? 'Nincs rögzített érték' : `${value}${unit ? ` ${unit}` : ''}`;
  }

  function measurementPairs(measurements = []) {
    const grouped = new Map();
    for (const row of measurements) {
      const key = row.definition_id || metricLabel(row);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(row);
    }
    return [...grouped.values()].map((rows) => {
      rows.sort((a, b) => new Date(b.measured_at) - new Date(a.measured_at));
      return { latest: rows[0], baseline: rows.at(-1) };
    });
  }

  function replaceCards(container, cards, emptyText) {
    if (!container) return;
    container.replaceChildren();
    if (!cards.length) {
      const empty = document.createElement('article'); empty.className = 'card';
      const heading = document.createElement('h3'); heading.textContent = emptyText;
      const copy = document.createElement('p'); copy.textContent = 'Amint új, ellenőrzött rekord érkezik, itt jelenik meg.';
      empty.append(heading, copy); container.appendChild(empty); return;
    }
    for (const card of cards) {
      const article = document.createElement('article'); article.className = `card${card.metric ? ' metric-card' : ''}`;
      const tag = document.createElement('span'); tag.className = `card-tag ${card.tagClass || 'tag-blue'}`; tag.textContent = card.tag;
      const heading = document.createElement('h3'); heading.textContent = card.title;
      const copy = document.createElement('p'); copy.textContent = card.copy;
      article.append(tag, heading, copy); container.appendChild(article);
    }
  }

  function renderPriorities(priorities = []) {
    const container = document.querySelector('[data-screen="member-home"] .card-grid');
    const classes = ['tag-purple', 'tag-green', 'tag-blue', 'tag-amber'];
    replaceCards(container, priorities.slice(0, 8).map((item, index) => ({
      tag: `${String(item.rank || index + 1).padStart(2, '0')} · JÓVÁHAGYOTT`,
      tagClass: classes[index % classes.length],
      title: item.title,
      copy: item.why_it_matters || item.target || 'Az ellátó csapat által kijelölt aktuális fókusz.',
    })), 'Jelenleg nincs aktív fókusz');
  }

  function renderMeasurements(measurements = []) {
    const pairs = measurementPairs(measurements);
    replaceCards(document.querySelector('[data-screen="baseline"] .card-grid'), pairs.slice(0, 8).map(({ baseline }) => ({
      metric: true, tag: metricLabel(baseline).toLocaleUpperCase('hu'), tagClass: 'tag-blue',
      title: metricValue(baseline), copy: `${huDate(baseline.measured_at)} · ${baseline.verification_status || 'rögzített'}`,
    })), 'Még nincs kiinduló mérés');
    replaceCards(document.querySelector('[data-screen="results"] .card-grid'), pairs.slice(0, 8).map(({ baseline, latest }) => ({
      metric: true, tag: metricLabel(latest).toLocaleUpperCase('hu'), tagClass: baseline === latest ? 'tag-blue' : 'tag-green',
      title: baseline === latest ? metricValue(latest) : `${metricValue(baseline)} → ${metricValue(latest)}`,
      copy: `${huDate(baseline.measured_at)} – ${huDate(latest.measured_at)} · leíró összehasonlítás`,
    })), 'Még nincs összehasonlítható mérés');
    const sourceCount = document.querySelector('[data-screen="results"] .info-box h2');
    if (sourceCount) sourceCount.lastChild.textContent = `${pairs.length} összehasonlítható mérési sor`;
  }

  function renderJourney(state) {
    const screen = document.querySelector('[data-screen="journey"]');
    const journey = state.journey;
    const duration = journey?.starts_on && journey?.ends_on ? Math.max(1, Math.round((new Date(journey.ends_on) - new Date(journey.starts_on)) / 86400000)) : 90;
    const day = Number(journey?.current_day || 0);
    const title = screen?.querySelector('.info-box h2');
    if (title) title.lastChild.textContent = journey ? `${day}. nap / ${duration}` : 'Nincs aktív program';
    const copy = screen?.querySelector('.info-box > p');
    if (copy) copy.textContent = journey ? `${journey.name} · ${huDate(journey.starts_on)} – ${huDate(journey.ends_on)}` : 'Az új program az ellátó csapat jóváhagyása után jelenik meg.';
    const progress = screen?.querySelector('.progress-bar span');
    if (progress) progress.style.width = `${Math.max(0, Math.min(100, Math.round(day / duration * 100)))}%`;
    const tbody = screen?.querySelector('tbody');
    if (!tbody) return;
    tbody.replaceChildren();
    for (const step of (state.steps || []).slice(0, 30)) {
      const row = document.createElement('tr');
      const when = document.createElement('td'); when.textContent = huDate(step.due_at);
      const name = document.createElement('td'); const strong = document.createElement('strong'); strong.textContent = step.title; name.appendChild(strong);
      const source = document.createElement('td'); source.textContent = step.instruction || step.step_type || 'Jóváhagyott programlépés';
      const statusCell = document.createElement('td'); const status = document.createElement('span'); status.className = `status-pill${step.status === 'complete' ? ' status-done' : step.status === 'available' ? ' status-current' : ''}`; status.textContent = step.status === 'complete' ? 'Elkészült' : step.status === 'available' ? 'Aktuális' : 'Következik'; statusCell.appendChild(status);
      row.append(when, name, source, statusCell); tbody.appendChild(row);
    }
  }

  function renderExperiments(state) {
    const screen = document.querySelector('[data-screen="experiments"]');
    const experiment = state.experiments?.find((item) => item.status === 'active') || state.experiments?.[0];
    const hero = screen?.querySelector('.info-box.box-accent');
    const title = hero?.querySelector('h2'); if (title) title.lastChild.textContent = experiment?.title || 'Nincs aktív kísérlet';
    const copy = hero?.querySelector(':scope > p'); if (copy) copy.textContent = experiment ? `${huDate(experiment.starts_on)} – ${huDate(experiment.ends_on)} · ${experiment.observation_goal || 'Jóváhagyott megfigyelési cél'}` : 'Az új kísérlet az ellátó csapat jóváhagyása után jelenik meg.';
    const observations = (state.observations || []).filter((item) => !experiment || item.experiment_id === experiment.id);
    replaceCards(screen?.querySelector('.card-grid'), observations.slice(0, 8).map((item, index) => ({
      metric: true, tag: item.source?.toLocaleUpperCase('hu') || 'MEGFIGYELÉS', tagClass: index ? 'tag-blue' : 'tag-green',
      title: item.score == null ? (item.note || 'Rögzített megfigyelés') : `${item.score} / 5`,
      copy: `${huDate(item.observed_at)} · saját rekord`,
    })), 'Még nincs megfigyelés');
  }

  function renderTimeline(state) {
    const list = document.querySelector('[data-screen="timeline"] .health-timeline');
    if (!list) return;
    const events = [
      ...(state.measurements || []).map((item) => ({ type: 'measurement', date: item.measured_at, tag: 'MÉRÉS', title: metricLabel(item), copy: `${metricValue(item)} · ${item.verification_status || 'rögzített'}` })),
      ...(state.experiments || []).map((item) => ({ type: 'program', date: item.starts_on, tag: 'KÍSÉRLET', title: item.title, copy: item.observation_goal || item.interpretation_boundary || 'Jóváhagyott megfigyelés' })),
      ...(state.appointments || []).map((item) => ({ type: 'appointment', date: item.starts_at, tag: item.status === 'scheduled' ? 'KÖVETKEZŐ' : 'KONZULTÁCIÓ', title: item.appointment_type || 'Konzultáció', copy: item.status === 'scheduled' ? 'Felkészülés elérhető' : 'Rögzített konzultáció' })),
    ].filter((item) => item.date).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 40);
    list.replaceChildren();
    for (const event of events) {
      const item = document.createElement('li'); item.dataset.eventType = event.type;
      const time = document.createElement('time'); time.dateTime = event.date; time.textContent = huDate(event.date);
      const body = document.createElement('div'); const tag = document.createElement('span'); tag.className = `card-tag ${event.type === 'measurement' ? 'tag-blue' : event.type === 'appointment' ? 'tag-purple' : 'tag-green'}`; tag.textContent = event.tag;
      const title = document.createElement('h3'); title.textContent = event.title; const copy = document.createElement('p'); copy.textContent = event.copy;
      body.append(tag, title, copy); item.append(time, body); list.appendChild(item);
    }
    const count = document.querySelector('[data-timeline-count]'); if (count) count.textContent = `${events.length} esemény látható`;
    const hero = document.querySelector('[data-screen="timeline"] .info-box p'); if (hero) hero.textContent = `${events.length} saját rekord időrendben · a mérési, program- és konzultációs eseményekből.`;
  }

  function renderAppointment(state) {
    const appointment = state.appointments?.find((item) => item.status === 'scheduled') || state.appointments?.[0];
    const screen = document.querySelector('[data-screen="appointment"]');
    const title = screen?.querySelector('.info-box.box-accent h2'); if (title) title.lastChild.textContent = appointment?.appointment_type || 'Nincs közelgő konzultáció';
    const copy = screen?.querySelector('.info-box.box-accent > p'); if (copy) copy.textContent = appointment ? `${huDate(appointment.starts_at, { dateStyle: 'long', timeStyle: 'short' })} · ${appointment.status === 'scheduled' ? 'Tervezett konzultáció' : 'Rögzített esemény'}` : 'Az új időpont az ellátó csapat rögzítése után jelenik meg.';
    const prep = document.querySelector('[data-prep-state]');
    if (prep) prep.textContent = state.consultationSummary ? 'A korábbi felkészülési összefoglaló piszkozatként elérhető.' : 'Még nincs mentett felkészülési összefoglaló.';
  }

  function renderMemberScreens(state) {
    renderProgram(state); renderPriorities(state.priorities); renderMeasurements(state.measurements);
    renderJourney(state); renderExperiments(state); renderTimeline(state); renderAppointment(state);
  }

  async function persistAction(action) {
    return api('/api/longevity/member/state', { method: 'POST', body: JSON.stringify(action) });
  }

  function updateWeekStatus() {
    const weekly = [...document.querySelectorAll('[data-step-id]')];
    const done = weekly.filter((input) => input.checked).length;
    const status = document.querySelector('[data-week-status]');
    if (status) status.textContent = weekly.length ? `${done} / ${weekly.length} heti lépés teljesítve` : 'Nincs aktuális heti lépés.';
  }

  function renderWeeklySteps(steps = []) {
    const container = document.querySelector('[data-weekly-steps]');
    if (!container) return;
    container.querySelectorAll('.task-row').forEach((node) => node.remove());
    const status = container.querySelector('[data-week-status]');
    for (const step of steps.filter((item) => ['available','complete'].includes(item.status)).slice(0, 8)) {
      const label = document.createElement('label'); label.className = 'task-row';
      const input = document.createElement('input'); input.type = 'checkbox'; input.checked = step.status === 'complete'; input.dataset.stepId = step.id;
      const content = document.createElement('span');
      const strong = document.createElement('strong'); strong.textContent = step.title;
      const small = document.createElement('small'); small.textContent = step.instruction || (step.due_at ? new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium' }).format(new Date(step.due_at)) : 'Aktuális lépés');
      content.append(strong, small); label.append(input, content); container.insertBefore(label, status);
      input.addEventListener('change', async () => {
        const next = input.checked; input.disabled = true;
        try { await persistAction({ type: 'step', stepId: step.id, completed: next }); updateWeekStatus(); }
        catch (error) { input.checked = !next; if (status) status.textContent = error.message; }
        finally { input.disabled = false; }
      });
    }
    updateWeekStatus();
  }

  function renderQuestions(questions = []) {
    const list = document.querySelector('[data-question-list]');
    const form = document.querySelector('[data-question-form]');
    if (!list || !form) return;
    list.querySelectorAll('.task-row').forEach((node) => node.remove());
    for (const question of questions) {
      const label = document.createElement('label'); label.className = 'task-row';
      const input = document.createElement('input'); input.type = 'checkbox'; input.checked = Boolean(question.selected);
      const content = document.createElement('span');
      const strong = document.createElement('strong'); strong.textContent = question.question;
      const small = document.createElement('small'); small.textContent = question.selected ? 'Saját kérdés · kiválasztva' : 'Saját kérdés';
      content.append(strong, small); label.append(input, content); list.insertBefore(label, form);
      input.addEventListener('change', async () => {
        input.disabled = true;
        try { await persistAction({ type: 'question-selection', questionId: question.id, selected: input.checked }); small.textContent = input.checked ? 'Saját kérdés · kiválasztva' : 'Saját kérdés'; }
        catch (error) { input.checked = !input.checked; small.textContent = error.message; }
        finally { input.disabled = false; }
      });
    }
  }

  document.querySelector('[data-question-form]')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.newQuestion;
    const question = input.value.trim();
    if (!question) return;
    input.disabled = true;
    try {
      const data = await persistAction({ type: 'question', question });
      memberState.questions.push(data.result?.[0] || { id: crypto.randomUUID(), question, selected: true });
      renderQuestions(memberState.questions);
      input.value = '';
    } catch (error) { input.setCustomValidity(error.message); input.reportValidity(); }
    finally { input.disabled = false; }
  });

  document.querySelectorAll('[data-checkin-score]').forEach((button) => button.addEventListener('click', async () => {
    const score = Number(button.dataset.checkinScore);
    const result = document.querySelector('[data-checkin-result]');
    document.querySelectorAll('[data-checkin-score]').forEach((item) => { item.disabled = true; });
    try {
      await persistAction({ type: 'checkin', energy: score });
      document.querySelectorAll('[data-checkin-score]').forEach((item) => item.classList.toggle('active', item === button));
      if (result) result.textContent = `Mai energiaszint rögzítve: ${score} / 5`;
    } catch (error) { if (result) result.textContent = error.message; }
    finally { document.querySelectorAll('[data-checkin-score]').forEach((item) => { item.disabled = false; }); }
  }));

  const drawer = document.querySelector('.assistant-drawer');
  const assistantOverlay = document.querySelector('.assistant-overlay');
  function openAssistant() {
    if (!drawer || !assistantOverlay) return;
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); assistantOverlay.hidden = false;
    setTimeout(() => drawer.querySelector('input:not(:disabled)')?.focus(), 250);
  }
  function closeAssistant() {
    if (!drawer || !assistantOverlay) return;
    drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); assistantOverlay.hidden = true;
  }
  document.querySelectorAll('[data-open-assistant]').forEach((button) => button.addEventListener('click', openAssistant));
  document.querySelectorAll('[data-close-assistant]').forEach((button) => button.addEventListener('click', closeAssistant));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { closeAssistant(); closeMobileMenu(); } });

  function setConnection(connection = {}, enabled = true) {
    const panel = document.querySelector('[data-ai-connection]');
    const status = document.querySelector('[data-ai-status]');
    const copy = document.querySelector('[data-ai-copy]');
    const connect = document.querySelector('[data-connect-codex]');
    const disconnect = document.querySelector('[data-disconnect-codex]');
    const connected = enabled && connection.status === 'connected';
    codexConnected = connected;
    panel?.classList.toggle('connected', connected);
    if (status) status.textContent = !enabled ? 'Jelenleg nincs bekapcsolva' : connected ? `Csatlakoztatva${connection.plan_type ? ` · ${connection.plan_type}` : ''}` : connection.status === 'quota_exceeded' ? 'A használati keret elérve' : connection.status === 'connecting' ? 'Kapcsolódás folyamatban' : 'Nincs csatlakoztatva';
    if (copy) copy.textContent = connected ? 'A Folyamatasszisztens a saját Codex hozzáférésedet használja.' : 'Kapcsold össze a ChatGPT-fiókodat, és használd a saját Codex hozzáférésedet.';
    if (connect) { connect.hidden = connected || !enabled; connect.disabled = false; }
    if (disconnect) disconnect.hidden = !connected;
    const input = document.querySelector('[data-chat-form] input');
    const submit = document.querySelector('[data-chat-form] button[type="submit"]');
    if (input) input.disabled = !connected;
    if (submit) submit.disabled = !connected;
    document.querySelectorAll('.quick-prompts button').forEach((button) => { button.disabled = !connected; });
  }

  async function refreshConnection() {
    try {
      const data = await api('/api/longevity/codex/status');
      setConnection(data.connection, data.enabled);
      return data.connection?.status === 'connected';
    } catch (error) {
      setConnection({ status: error.code === 'CODEX_QUOTA' ? 'quota_exceeded' : 'unavailable' }, true);
      return false;
    }
  }

  document.querySelector('[data-connect-codex]')?.addEventListener('click', async (event) => {
    const button = event.currentTarget; button.disabled = true;
    try {
      const data = await api('/api/longevity/codex/connect', { method: 'POST', body: '{}' });
      const box = document.querySelector('[data-device-code]');
      const link = document.querySelector('[data-device-url]');
      const code = document.querySelector('[data-device-user-code]');
      if (box) box.hidden = false;
      if (link) { link.href = data.verificationUrl; link.textContent = data.verificationUrl; }
      if (code) code.textContent = data.userCode;
      setConnection({ status: 'connecting' }, true);
      if (window.LongevityNative) await window.LongevityNative.openExternal(data.verificationUrl);
      else window.open(data.verificationUrl, '_blank', 'noopener,noreferrer');
      let attempts = 0;
      const poll = setInterval(async () => { attempts += 1; if (await refreshConnection() || attempts >= 100) clearInterval(poll); }, 3000);
    } catch (error) {
      const status = document.querySelector('[data-ai-status]');
      if (status) status.textContent = error.message;
      button.disabled = false;
    }
  });

  document.querySelector('[data-disconnect-codex]')?.addEventListener('click', async (event) => {
    event.currentTarget.disabled = true;
    try { await api('/api/longevity/codex/disconnect', { method: 'POST', body: '{}' }); setConnection({ status: 'disconnected' }, true); }
    catch (error) { const status = document.querySelector('[data-ai-status]'); if (status) status.textContent = error.message; }
    finally { event.currentTarget.disabled = false; }
  });

  const messages = document.querySelector('[data-chat-messages]');
  function addMessage(text, role, sources = [], extra = '') {
    if (!messages) return null;
    const item = document.createElement('div'); item.className = `message ${role}`;
    const paragraph = document.createElement('p'); paragraph.textContent = text; item.appendChild(paragraph);
    if (sources.length || extra) {
      const small = document.createElement('small');
      const labels = sources.map((source) => `${source.label}${source.date ? ` · ${new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium' }).format(new Date(source.date))}` : ''}`);
      small.textContent = [labels.length ? `Források: ${labels.join(' · ')}` : '', extra].filter(Boolean).join(' · ');
      item.appendChild(small);
    }
    messages.appendChild(item); messages.scrollTop = messages.scrollHeight;
    return item;
  }

  async function askAssistant(question) {
    if (!codexConnected || activeRequest) return;
    lastQuestion = question;
    addMessage(question, 'user');
    const loading = addMessage('A saját rekordjaid biztonságos feldolgozása folyamatban', 'assistant'); loading?.classList.add('loading');
    const controller = new AbortController(); activeRequest = controller;
    const cancel = document.querySelector('[data-cancel-assistant]');
    const retry = document.querySelector('[data-retry-assistant]');
    if (cancel) cancel.hidden = false;
    if (retry) retry.hidden = true;
    try {
      const nativeRequest = window.LongevityNative?.request;
      const response = await (nativeRequest || fetch)(
        '/api/longevity/codex/chat', {
        method: 'POST', ...(nativeRequest ? {} : { credentials: 'same-origin' }), signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ question }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw Object.assign(new Error(data.error || 'A Codex jelenleg nem érhető el.'), { code: data.code, status: response.status });
      }
      loading?.classList.remove('loading');
      const paragraph = loading?.querySelector('p');
      if (paragraph) paragraph.textContent = '';
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let sources = [];
      let maskedCount = 0;
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const block of events) {
          const event = block.match(/^event:\s*(.+)$/m)?.[1];
          const raw = block.match(/^data:\s*(.+)$/m)?.[1];
          if (!event || !raw) continue;
          const data = JSON.parse(raw);
          if (event === 'status' && paragraph && !paragraph.textContent) paragraph.textContent = data.message;
          if (event === 'delta' && paragraph) {
            if (/folyamatban|elkészült/.test(paragraph.textContent)) paragraph.textContent = '';
            paragraph.textContent += data.text;
            messages.scrollTop = messages.scrollHeight;
          }
          if (event === 'done') { sources = data.sources || []; maskedCount = data.maskedCount || 0; }
          if (event === 'error') throw Object.assign(new Error(data.error), { code: data.code });
        }
        if (done) break;
      }
      if (loading && (sources.length || maskedCount)) {
        const small = document.createElement('small');
        const labels = sources.map((source) => `${source.label}${source.date ? ` · ${new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium' }).format(new Date(source.date))}` : ''}`);
        small.textContent = [`Források: ${labels.join(' · ')}`, maskedCount ? `${maskedCount} érzékeny adat maszkolva` : 'AI-védelem aktív'].filter(Boolean).join(' · ');
        loading.appendChild(small);
      }
    } catch (error) {
      if (error.name !== 'AbortError') { loading?.remove(); const item = addMessage(error.message, 'assistant'); item?.classList.add('error'); if (retry) retry.hidden = false; }
      else loading?.remove();
    } finally { activeRequest = null; if (cancel) cancel.hidden = true; }
  }

  document.querySelector('[data-cancel-assistant]')?.addEventListener('click', () => activeRequest?.abort());
  document.querySelector('[data-retry-assistant]')?.addEventListener('click', () => askAssistant(lastQuestion));
  document.querySelectorAll('.quick-prompts button').forEach((button) => button.addEventListener('click', () => askAssistant(button.textContent.trim())));
  document.querySelector('[data-chat-form]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = event.currentTarget.elements.question;
    const value = input.value.trim();
    if (!value) return;
    input.value = '';
    askAssistant(value);
  });

  document.querySelector('[data-prepare-summary]')?.addEventListener('click', async (event) => {
    const output = document.querySelector('[data-consultation-ai-output]');
    if (!codexConnected) { openAssistant(); return; }
    event.currentTarget.disabled = true;
    if (output) { output.hidden = false; output.textContent = 'Az összefoglaló biztonságos elkészítése folyamatban van…'; }
    try {
      const appointment = memberState?.appointments?.find((item) => item.status === 'scheduled');
      const data = await api('/api/longevity/codex/consultation-summary', { method: 'POST', body: JSON.stringify({ appointmentId: appointment?.id || null }) });
      if (output) output.textContent = `${data.answer}\n\nForrások: ${(data.sources || []).map((source) => source.label).join(' · ')}`;
      const prep = document.querySelector('[data-prep-state]');
      if (prep) prep.textContent = 'Az AI-val készített felkészülési összefoglaló piszkozatként mentve.';
    } catch (error) { if (output) output.textContent = error.message; }
    finally { event.currentTarget.disabled = false; }
  });

  async function bootstrapMember() {
    if (!isMember) return;
    try {
      const data = await api('/api/longevity/member/bootstrap');
      memberState = data.state;
      renderMemberScreens(memberState);
      renderWeeklySteps(memberState.steps);
      renderQuestions(memberState.questions);
      setConnection(data.ai.connection, data.ai.enabled);
      setAuthGate('', { hide: true });
      if (data.ai.enabled) refreshConnection();
    } catch (error) {
      if (error.status === 401) setAuthGate('A saját Longevity-adataid megnyitásához jelentkezz be.', { login: true });
      else setAuthGate(error.message || 'A biztonságos ügyfélmunkamenet most nem tölthető be.');
    }
  }
  bootstrapMember();
})();
