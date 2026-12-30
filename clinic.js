(() => {
  if (document.body.dataset.portal !== 'clinic') return;
  const main = document.querySelector('#main-content');
  let state = null; let selectedMemberId = null; let connected = false; let activeController = null;
  const api = async (path, options = {}) => {
    const request = window.LongevityNative?.request;
    const response = request
      ? await request(path, options)
      : await fetch(path, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error || 'A művelet most nem hajtható végre.'), { code: data.code, status: response.status });
    return data;
  };
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  function gate(message, { login = false, pending = false } = {}) {
    let node = document.querySelector('[data-clinic-auth-gate]');
    if (!node) { node = el('<div class="member-auth-gate" data-clinic-auth-gate role="status" aria-live="polite"><div><span class="auth-spinner" aria-hidden="true"></span><strong>Biztonságos klinikai munkamenet ellenőrzése</strong><p></p><a hidden>Bejelentkezés</a></div></div>'); main.prepend(node); }
    node.hidden = false;
    node.querySelector('.auth-spinner').hidden = !pending;
    node.querySelector('strong').textContent = pending ? 'Biztonságos klinikai munkamenet ellenőrzése' : login ? 'Bejelentkezés szükséges' : 'A klinikai munkatér nem érhető el';
    node.querySelector('p').textContent = message;
    node.querySelector('a').hidden = !login;
    node.querySelector('a').href = '/belepes?next=' + encodeURIComponent(location.pathname);
  }
  function hideGate() { document.querySelector('[data-clinic-auth-gate]')?.setAttribute('hidden', ''); }
  function assistantUi() {
    if (document.querySelector('[data-clinical-copilot]')) return;
    const drawer = el('<aside class="assistant-drawer clinical-copilot" data-clinical-copilot aria-label="Clinical Copilot" aria-hidden="true"><header class="assistant-header"><div><span class="card-tag tag-purple">AI TERVEZET · SZAKMAI FELÜLVIZSGÁLAT</span><h2>Clinical Copilot</h2></div><button type="button" data-close-clinical aria-label="Bezárás">×</button></header><section class="ai-connection" data-clinic-connection><div><span class="connection-dot"></span><strong>Codex</strong><small data-clinic-status>Nincs csatlakoztatva</small></div><p>Kapcsold össze a saját ChatGPT/Codex fiókodat. A közvetlen azonosítók feldolgozás előtt maszkolva lesznek.</p><p class="privacy-state">AI-védelem: <strong>aktív</strong></p><div class="device-code" data-clinic-device hidden><span>Nyisd meg:</span><a target="_blank" rel="noopener noreferrer"></a><span>Kód:</span><strong></strong></div><button type="button" data-clinic-connect>Codex csatlakoztatása</button><button type="button" data-clinic-disconnect hidden>Kapcsolat bontása</button></section><div class="assistant-boundary"><strong>Klinikai határ</strong><p>A Copilot csak tervezetet készít. Nem diagnosztizál, nem módosít programot, és nem küld automatikusan üzenetet.</p></div><div class="assistant-messages" data-clinical-messages aria-live="polite"><div class="message assistant"><p>Válassz ügyfelet vagy használj egy munkafolyamat-gombot. Minden eredmény szakmai felülvizsgálatot igényel.</p></div></div><div class="quick-prompts"><button type="button" data-clinical-operation="attention_summary">Figyelmi lista összefoglalása</button><button type="button" data-clinical-operation="patient_summary">Ügyfélösszefoglaló</button><button type="button" data-clinical-operation="consultation_brief">Konzultációs összefoglaló</button><button type="button" data-clinical-operation="follow_up_draft">Utánkövetési tervezet</button></div><form class="assistant-composer" data-clinical-form><label for="clinical-question">Klinikai kérdés</label><div><input id="clinical-question" name="question" maxlength="1200" placeholder="A kiválasztott ügyfél engedélyezett rekordjai alapján…" disabled><button type="submit" disabled aria-label="Küldés">→</button></div><p class="assistant-action-row"><button type="button" data-clinical-cancel hidden>Megszakítás</button></p></form></aside>');
    const overlay = el('<div class="assistant-overlay" data-close-clinical hidden></div>'); document.body.append(overlay, drawer);
    const open = () => { drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); overlay.hidden = false; };
    const close = () => { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); overlay.hidden = true; };
    // Workflow actions are inserted after the static page has rendered; delegate
    // the trigger so every button opens both the drawer and its focus overlay.
    document.addEventListener('click', (event) => { if (event.target.closest('[data-open-clinical]')) open(); });
    overlay.addEventListener('click', close); drawer.querySelector('[data-close-clinical]').addEventListener('click', close);
    drawer.querySelector('[data-clinic-connect]').addEventListener('click', connect); drawer.querySelector('[data-clinic-disconnect]').addEventListener('click', disconnect);
    drawer.querySelector('[data-clinical-form]').addEventListener('submit', (event) => { event.preventDefault(); const question = event.currentTarget.elements.question.value.trim(); if (question) run('clinical_copilot', question); });
    drawer.querySelectorAll('[data-clinical-operation]').forEach((button) => button.addEventListener('click', () => run(button.dataset.clinicalOperation)));
    drawer.querySelector('[data-clinical-cancel]').addEventListener('click', () => activeController?.abort());
  }
  function setConnection(ai = {}) {
    const panel = document.querySelector('[data-clinic-connection]'); if (!panel) return;
    connected = Boolean(ai.enabled && ai.connection?.status === 'connected'); panel.classList.toggle('connected', connected);
    panel.querySelector('[data-clinic-status]').textContent = !ai.enabled ? 'Jelenleg nincs bekapcsolva' : connected ? `Csatlakoztatva${ai.connection.plan_type ? ' · ' + ai.connection.plan_type : ''}` : ai.connection?.status === 'quota_exceeded' ? 'A használati keret elérve' : 'Nincs csatlakoztatva';
    panel.querySelector('[data-clinic-connect]').hidden = connected || !ai.enabled; panel.querySelector('[data-clinic-disconnect]').hidden = !connected;
    document.querySelector('[data-clinical-form] input').disabled = !connected; document.querySelector('[data-clinical-form] button[type="submit"]').disabled = !connected;
  }
  async function refreshConnection() { const data = await api('/api/longevity/clinic/codex/status'); setConnection(data); return data; }
  async function connect() { const data = await api('/api/longevity/clinic/codex/connect', { method: 'POST', body: '{}' }); const device = document.querySelector('[data-clinic-device]'); device.hidden = false; device.querySelector('a').href = data.verificationUrl; device.querySelector('a').textContent = data.verificationUrl; device.querySelector('strong').textContent = data.userCode; if (window.LongevityNative) await window.LongevityNative.openExternal(data.verificationUrl); else window.open(data.verificationUrl, '_blank', 'noopener,noreferrer'); const timer = setInterval(async () => { try { if ((await refreshConnection()).connection?.status === 'connected') clearInterval(timer); } catch {} }, 3000); }
  async function disconnect() { await api('/api/longevity/clinic/codex/disconnect', { method: 'POST', body: '{}' }); setConnection({ enabled: true, connection: { status: 'disconnected' } }); }
  function message(text, role = 'assistant', sources = [], meta = '') { const box = document.querySelector('[data-clinical-messages]'); const item = el(`<div class="message ${role}"><p></p></div>`); item.querySelector('p').textContent = text; if (sources.length || meta) { const small = document.createElement('small'); small.textContent = [sources.length ? 'Források: ' + sources.map((x) => x.label).join(' · ') : '', meta].filter(Boolean).join(' · '); item.append(small); } box.append(item); box.scrollTop = box.scrollHeight; return item; }
  async function run(operation, question = '') {
    if (!connected || activeController) return;
    if (operation !== 'attention_summary' && !selectedMemberId) { message('Előbb válassz egy jogosult ügyfelet az ügyféllistából.', 'assistant'); return; }
    const loading = message('A minimális, maszkolt klinikai kontextus előkészítése folyamatban van…'); loading.classList.add('loading'); activeController = new AbortController(); document.querySelector('[data-clinical-cancel]').hidden = false;
    try { const data = await api('/api/longevity/clinic/codex/copilot', { method: 'POST', signal: activeController.signal, body: JSON.stringify({ operation, question, memberId: selectedMemberId }) }); loading.remove(); const result = message(data.answer, 'assistant', data.sources || [], `AI TERVEZET · ${data.maskedCount || 0} azonosító maszkolva`); if (data.draftId) { const approve = document.createElement('button'); approve.className = 'lj-btn secondary small'; approve.type = 'button'; approve.textContent = 'Tervezet felülvizsgálva jóváhagyom'; approve.addEventListener('click', async () => { await api('/api/longevity/clinic/codex/copilot', { method: 'POST', body: JSON.stringify({ action: 'approve', draftId: data.draftId, editedText: data.answer }) }); approve.textContent = 'Jóváhagyva'; approve.disabled = true; }); result.append(approve); } }
    catch (error) { loading.remove(); if (error.name !== 'AbortError') message(error.message, 'assistant'); }
    finally { activeController = null; document.querySelector('[data-clinical-cancel]').hidden = true; }
  }
  function renderDashboard(data) {
    const dashboard = data.dashboard; const members = dashboard.members || []; const consultations = dashboard.appointments || []; const retests = dashboard.retests || [];
    const title = document.querySelector('[data-screen="clinic-home"] .page-title h1'); if (title) title.textContent = 'Klinikai áttekintés';
    const hero = document.querySelector('[data-screen="clinic-home"] .box-accent p'); if (hero) hero.textContent = `${members.length} jogosult aktív ügyfél · ${retests.length} esedékes újramérés · ${consultations.length} közelgő konzultáció.`;
    const tbody = document.querySelector('[data-member-table]'); if (tbody) { tbody.textContent = ''; members.forEach((member) => { const appointment = consultations.find((x) => x.member_id === member.id); const retest = retests.find((x) => x.member_id === member.id); const row = el('<tr><td><button class="table-link" type="button"></button></td><td>Aktív folyamat</td><td>—</td><td></td><td><span class="status-pill status-done">Aktív</span></td></tr>'); row.querySelector('button').textContent = member.display_name; row.querySelector('button').addEventListener('click', () => selectPatient(member.id, member.display_name)); row.children[3].textContent = retest ? `Újramérés · ${retest.due_on}` : appointment ? `Konzultáció · ${new Date(appointment.starts_at).toLocaleDateString('hu-HU')}` : 'Nincs közelgő lépés'; tbody.append(row); }); }
  }
  async function selectPatient(memberId, displayName) { selectedMemberId = memberId; const data = await api('/api/longevity/clinic/patient?memberId=' + encodeURIComponent(memberId)); const prep = document.querySelector('[data-screen="clinic-prep"]'); const title = prep?.querySelector('.box-accent h2'); if (title) title.textContent = displayName + ' · klinikai előkészítés'; const copy = prep?.querySelector('.box-accent p'); if (copy) copy.textContent = `${data.state.journey?.name || 'Aktív program'} · ${data.state.journey?.current_day || '—'}. nap · engedélyezett klinikai nézet`; document.querySelector('[data-nav-view="clinic-prep"]')?.click(); document.querySelector('[data-open-clinical]')?.click(); }
  async function bootstrap() { gate('A klinikai hozzáférés ellenőrzése folyamatban van.', { pending: true }); assistantUi(); document.querySelectorAll('.page-title').forEach((title) => { if (title.closest('[data-screen="clinic-home"], [data-screen="members"], [data-screen="clinic-prep"], [data-screen="retests"]') && !title.querySelector('[data-open-clinical]')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lj-btn secondary small'; b.dataset.openClinical = ''; b.textContent = 'Clinical Copilot'; title.after(b); } });
    try { const data = await api('/api/longevity/clinic/bootstrap'); state = data; renderDashboard(data); hideGate(); setConnection(data.ai); if (data.ai.enabled) refreshConnection().catch(() => {}); } catch (error) { gate(error.status === 401 ? 'A klinikai munkatér megnyitásához jelentkezz be.' : error.message, { login: error.status === 401 }); }
  }
  bootstrap();
})();
