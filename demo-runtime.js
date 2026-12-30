/*
 * Longevity Journey OS — nyilvános bemutató futtatókörnyezet.
 *
 * Az ügyfélalkalmazás és a klinikai vezérlőpult
 * mindenki számára, bejelentkezés nélkül kipróbálható. Ez a szkript a
 * `window.LongevityNative.request` hídon keresztül minden `/api/longevity/*`
 * hívást elkap, és beépített mintaadatokból szolgál ki. Az app.js és a clinic.js módosítás nélkül fut.
 *
 * Az itteni válaszok mintaadatok. Valódi páciensadatot nem tartalmaznak, és
 * egészségügyi következtetésre nem használhatók. A látogató módosításai
 * (feladat kipipálása, kérdés hozzáadása, energiaszint) csak a saját
 * böngészőjében, localStorage-ban élnek.
 */
(() => {
  if (window.LongevityNative) return;

  const STORE_KEY = 'longevity-demo-v1';
  const iso = (d) => new Date(d).toISOString();
  const daysAgo = (n) => iso(Date.now() - n * 86400000);
  const daysAhead = (n) => iso(Date.now() + n * 86400000);

  /* ----------------------------- mintaadatok ---------------------------- */

  const def = (display_name, canonical_name, category) => ({ display_name, canonical_name, category });
  const pair = (definition_id, meta, unit, base, latest, opts = {}) => ([
    { id: `${definition_id}-base`, definition_id, measured_at: '2026-07-15', normalized_value: opts.text ? null : base, normalized_unit: unit, original_numeric_value: opts.text ? null : base, original_unit: unit, original_text_value: opts.text ? base : null, verification_status: 'verified', longevity_measurement_definitions: meta },
    { id: `${definition_id}-latest`, definition_id, measured_at: '2026-08-25', normalized_value: opts.text ? null : latest, normalized_unit: unit, original_numeric_value: opts.text ? null : latest, original_unit: unit, original_text_value: opts.text ? latest : null, verification_status: 'verified', longevity_measurement_definitions: meta },
  ]);

  function freshMemberState() {
    return {
      member: { display_name: 'Kovács Andrea', locale: 'hu-HU', onboarding_status: 'complete' },
      journey: { id: 'j1', name: 'Női Longevity Alapprogram', status: 'active', starts_on: '2026-07-15', ends_on: '2026-10-13', current_day: 42 },
      priorities: [
        { id: 'p1', rank: 1, title: 'Alvás rendszeressége', why_it_matters: 'Az azonos lefekvési idősáv a jelenlegi szakasz fő fókusza.', target: '23:00 ± 30 perc', source: 'ellátó csapat', starts_on: '2026-07-15', ends_on: '2026-09-02' },
        { id: 'p2', rank: 2, title: 'Aerob állóképesség', why_it_matters: 'Heti két könnyű aerob alkalom tartja a kapacitást.', target: '2 alkalom / hét', source: 'ellátó csapat', starts_on: '2026-07-15', ends_on: '2026-10-13' },
        { id: 'p3', rank: 3, title: 'Metabolikus egyensúly', why_it_matters: 'A következő értékelésig fenntartási fókusz.', target: 'Fenntartás', source: 'ellátó csapat', starts_on: '2026-07-15', ends_on: '2026-10-13' },
      ],
      measurements: [
        ...pair('vo2', def('VO₂ max', 'vo2_max', 'fitness'), 'ml/kg/perc', 39, 43),
        ...pair('sleep', def('Alvás időtartama', 'sleep_duration', 'sleep'), '', '6 óra 42 perc', '7 óra 9 perc', { text: true }),
        ...pair('hrv', def('HRV', 'hrv_rmssd', 'recovery'), 'ms', 41, 48),
        ...pair('rhr', def('Nyugalmi pulzus', 'resting_hr', 'recovery'), '1/perc', 62, 58),
        ...pair('hba1c', def('HbA1c', 'hba1c', 'metabolic'), '%', 5.6, 5.4),
        ...pair('crp', def('hs-CRP', 'hs_crp', 'metabolic'), 'mg/l', 1.8, 1.1),
      ],
      steps: [
        { id: 's1', journey_id: 'j1', step_type: 'assessment', title: 'Kiinduló állapotfelmérés', instruction: 'Labor + szakember', due_at: '2026-07-15', status: 'complete', completed_at: '2026-07-15' },
        { id: 's2', journey_id: 'j1', step_type: 'lesson', title: 'Alvási alapok áttekintése', instruction: 'Jóváhagyott tudásanyag', due_at: '2026-07-22', status: 'complete', completed_at: '2026-07-22' },
        { id: 's3', journey_id: 'j1', step_type: 'checkin', title: 'Harmadik heti állapotfelmérés', instruction: 'Ügyfél + ellátó csapat', due_at: '2026-08-05', status: 'complete', completed_at: '2026-08-06' },
        { id: 's4', journey_id: 'j1', step_type: 'task', title: 'Következetes lefekvési idő ezen a héten', instruction: 'Cél: 23:00 ± 30 perc, legalább 5 este', due_at: daysAhead(2), status: 'available', completed_at: null },
        { id: 's5', journey_id: 'j1', step_type: 'task', title: 'Két könnyű aerob alkalom', instruction: '30–40 perc, beszédtempó', due_at: daysAhead(3), status: 'available', completed_at: null },
        { id: 's6', journey_id: 'j1', step_type: 'checkin', title: 'Heti állapotfelmérés kitöltése', instruction: 'Körülbelül 60 másodperc', due_at: daysAhead(1), status: 'available', completed_at: null },
        { id: 's7', journey_id: 'j1', step_type: 'consultation', title: 'Haladási konzultáció', instruction: 'ellátó szakember', due_at: '2026-09-02', status: 'upcoming', completed_at: null },
        { id: 's8', journey_id: 'j1', step_type: 'assessment', title: 'Köztes állapotfelmérés', instruction: 'Ellátó csapat', due_at: '2026-09-13', status: 'upcoming', completed_at: null },
        { id: 's9', journey_id: 'j1', step_type: 'assessment', title: 'Teljes újramérés', instruction: 'Labor + szakember', due_at: '2026-10-13', status: 'upcoming', completed_at: null },
      ],
      experiments: [
        { id: 'e1', title: 'Alvás rendszeressége', observation_goal: 'Azonos 45 perces lefekvési idősáv tartása', starts_on: '2026-08-03', ends_on: '2026-09-01', status: 'active', interpretation_boundary: 'Leíró trend, oksági állítás nélkül' },
      ],
      observations: [
        { id: 'o1', experiment_id: 'e1', observed_at: daysAgo(1), source: 'eszköz', score: 4, note: null, measurement_id: null },
        { id: 'o2', experiment_id: 'e1', observed_at: daysAgo(3), source: 'saját', score: 4, note: null, measurement_id: null },
        { id: 'o3', experiment_id: 'e1', observed_at: daysAgo(6), source: 'eszköz', score: 3, note: null, measurement_id: null },
        { id: 'o4', experiment_id: 'e1', observed_at: daysAgo(9), source: 'saját', score: null, note: 'Korai lefekvés, de két ébredés az éjszaka.', measurement_id: null },
      ],
      checkins: [
        { id: 'c1', journey_id: 'j1', due_at: daysAgo(7), completed_at: daysAgo(7), responses: { energy: 4 }, clinician_status: 'unreviewed' },
        { id: 'c2', journey_id: 'j1', due_at: daysAgo(14), completed_at: daysAgo(13), responses: { energy: 3 }, clinician_status: 'reviewed' },
      ],
      appointments: [
        { id: 'a1', appointment_type: 'Haladási konzultáció', starts_at: '2026-09-02T10:30:00+02:00', ends_at: '2026-09-02T11:00:00+02:00', status: 'scheduled', preparation_summary_status: 'ready' },
        { id: 'a0', appointment_type: 'Eredményáttekintés', starts_at: '2025-07-24T09:00:00+02:00', ends_at: '2025-07-24T09:30:00+02:00', status: 'completed', preparation_summary_status: 'archived' },
      ],
      questions: [
        { id: 'q1', question: 'Mit jelenthet az alvási trend a következő szakasz szempontjából?', selected: true, created_at: daysAgo(4) },
        { id: 'q2', question: 'Érdemes-e megtartani a jelenlegi aerob fókuszt?', selected: true, created_at: daysAgo(4) },
        { id: 'q3', question: 'Mi legyen a következő 45 nap legfontosabb prioritása?', selected: false, created_at: daysAgo(2) },
      ],
      consultationSummary: null,
    };
  }

  const CLINIC_MEMBERS = [
    { id: 'm1', display_name: 'Kovács Andrea', last_activity_at: daysAgo(1), program: 'Női Longevity Alapprogram', day: 42 },
    { id: 'm2', display_name: 'Tóth Gábor', last_activity_at: daysAgo(11), program: 'Teljesítmény 90', day: 96 },
    { id: 'm3', display_name: 'Nagy Eszter', last_activity_at: daysAgo(2), program: 'Metabolikus fókusz', day: 21 },
    { id: 'm4', display_name: 'Szabó Péter', last_activity_at: daysAgo(4), program: 'Alapprogram', day: 63 },
    { id: 'm5', display_name: 'Horváth Júlia', last_activity_at: daysAgo(1), program: 'Női Longevity Alapprogram', day: 12 },
    { id: 'm6', display_name: 'Kiss Máté', last_activity_at: daysAgo(15), program: 'Alapprogram', day: 28 },
    { id: 'm7', display_name: 'Varga Anna', last_activity_at: daysAgo(3), program: 'Regeneráció', day: 74 },
    { id: 'm8', display_name: 'Balogh Dénes', last_activity_at: daysAgo(6), program: 'Teljesítmény 90', day: 45 },
    { id: 'm9', display_name: 'Molnár Kata', last_activity_at: daysAgo(2), program: 'Metabolikus fókusz', day: 88 },
    { id: 'm10', display_name: 'Farkas Zoltán', last_activity_at: daysAgo(8), program: 'Alapprogram', day: 35 },
  ];

  const CLINIC_DASHBOARD = {
    members: CLINIC_MEMBERS.map(({ id, display_name, last_activity_at }) => ({ id, display_name, last_activity_at })),
    appointments: [
      { id: 'ca1', member_id: 'm1', starts_at: '2026-09-02T10:30:00+02:00', appointment_type: 'Haladási konzultáció' },
      { id: 'ca2', member_id: 'm3', starts_at: daysAhead(2), appointment_type: 'Indulási konzultáció' },
      { id: 'ca3', member_id: 'm7', starts_at: daysAhead(4), appointment_type: 'Eredményáttekintés' },
    ],
    retests: [
      { id: 'cr1', member_id: 'm2', due_on: daysAgo(9).slice(0, 10), status: 'overdue' },
      { id: 'cr2', member_id: 'm4', due_on: daysAhead(6).slice(0, 10), status: 'due' },
      { id: 'cr3', member_id: 'm9', due_on: daysAhead(12).slice(0, 10), status: 'due' },
    ],
  };

  function clinicPatientState(memberId) {
    const m = CLINIC_MEMBERS.find((x) => x.id === memberId) || CLINIC_MEMBERS[0];
    const full = freshMemberState();
    return {
      member: { id: m.id, display_name: m.display_name, onboarding_status: 'complete', status: 'active', last_activity_at: m.last_activity_at },
      journey: { id: `j-${m.id}`, name: m.program, status: 'active', starts_on: '2026-07-15', ends_on: '2026-10-13', current_day: m.day },
      priorities: full.priorities,
      measurements: full.measurements,
      experiments: full.experiments,
      observations: full.observations,
      checkins: full.checkins,
      appointments: full.appointments,
      retests: [],
      questions: full.questions.filter((q) => q.selected).map(({ question, created_at }) => ({ question, created_at })),
      steps: full.steps,
    };
  }

  /* ------------------------- állapot + perzisztencia ------------------- */

  let member = freshMemberState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.steps)) member.steps = member.steps.map((s) => ({ ...s, ...(saved.steps.find((x) => x.id === s.id) || {}) }));
      if (Array.isArray(saved.questions)) member.questions = saved.questions;
      if (Array.isArray(saved.checkins)) member.checkins = saved.checkins.concat(member.checkins).slice(0, 12);
    }
  } catch (_) { /* privát ablak vagy tiltott tároló — mintaadatokkal indulunk */ }

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        steps: member.steps.map(({ id, status, completed_at }) => ({ id, status, completed_at })),
        questions: member.questions,
        checkins: member.checkins,
      }));
    } catch (_) { /* nem kritikus */ }
  }

  /* ----------------------------- válaszréteg --------------------------- */

  const AI_ENABLED = { enabled: true, connection: { status: 'connected', plan_type: 'minta' } };
  const SOURCES = [{ label: 'Kiinduló állapot', date: '2026-07-15' }, { label: 'Legutóbbi mérések', date: '2026-08-25' }, { label: 'Heti visszajelzések' }, { label: '90 napos folyamat' }];

  function memberAnswer(question) {
    const q = String(question || '').toLowerCase();
    if (/diagn|gyógyszer|gyogyszer|kezel|adag|recept/.test(q)) {
      return 'Diagnózist és kezelési javaslatot nem adok. Vidd a kérdést az ellátó csapatod elé a szeptember 2-i haladási konzultáción. Ha sürgős, akut tünetet észlelsz, fordulj közvetlenül orvoshoz.';
    }
    if (/változ|valtoz|kiindul|eredmén|eredmen|javul|trend/.test(q)) {
      return 'A rögzített adataid szerint az átlagos alvásidő 6 óra 42 percről 7 óra 9 percre, a VO₂ max 39-ről 43 ml/kg/percre nőtt a kiinduló méréshez képest, az energiaszinted heti átlaga pedig 3/5-ről 4/5-re emelkedett. A testösszetétel érdemben nem változott. Ezek együttjáró megfigyelések; a rendszer nem állítja, hogy egy beavatkozás okozta a változást.';
    }
    if (/cél|cel|fókusz|fokusz|priorit|mit csináljak|mit kell/.test(q)) {
      return 'A jelenleg jóváhagyott három fókuszod: 1) alvás rendszeressége (azonos lefekvési idősáv), 2) aerob állóképesség (heti két könnyű alkalom), 3) metabolikus egyensúly (fenntartás). A héten három lépés aktív, mégpedig a következetes lefekvési idő, a két aerob alkalom és a heti állapotfelmérés.';
    }
    if (/konzult|kérdez|kerdez|kérdés|kerdes|felkész|felkesz/.test(q)) {
      return 'A szeptember 2-i konzultációra érdemes felvinni az alvási trend értelmezését a következő szakasz szempontjából, a jelenlegi aerob fókusz fenntartását és a következő 45 nap fő prioritását. A két kiválasztott kérdésed már a felkészülési listán van.';
    }
    return 'A felületen elérhető rekordjaid alapján az alvásod és az aerob kapacitásod javuló trendet mutat, a 90 napos program 42. napján jársz. Írd le pontosabban, melyik területről (alvás, aerob, mérések, konzultáció) szeretnél többet tudni.';
  }

  function clinicDraft(operation, memberId) {
    const name = (CLINIC_MEMBERS.find((x) => x.id === memberId) || {}).display_name || 'a kiválasztott ügyfél';
    const map = {
      attention_summary: 'Ma három ügyfél igényel figyelmet. Tóth Gábor újramérése 9 napja esedékes, javasolt egy utánkövető üzenet és időpont. Szabó Péter újramérése 6 napon belül lejár. Nagy Eszternél az indulási konzultáció 2 napon belül esedékes, a kiinduló adatfelvétel részben hiányos. A lista adminisztratív rangsor, nem klinikai prioritás.',
      patient_summary: `${name} · 42. nap / 90. Két emelkedő trend a kiinduló méréshez képest: alvásidő +27 perc, VO₂ max 39 → 43 ml/kg/perc. A testösszetétel stabil. Heti aktivitás 82%, energiaszint 3/5 → 4/5 (ügyfél által rögzítve). Nyitott kérdések: alvási trend értelmezése, aerob fókusz fenntartása.`,
      consultation_brief: `Konzultációs összefoglaló — ${name}, 2026. szeptember 2.\n\n1. Változások: alvás +27 perc, VO₂ max +4, energiaszint +1 pont. Testösszetétel változatlan.\n2. Folyamat: 3/6 mérföldkő kész, heti aktivitás 82%.\n3. Ügyfél kérdései: alvási trend, aerob fókusz.\n4. Javasolt döntési pontok: a 45 napos prioritás megerősítése vagy módosítása.`,
      follow_up_draft: `Utánkövetési tervezet — ${name}\n\nKöszönjük a heti visszajelzéseket. A rögzített adatok szerint az alvás és az aerob kapacitás a jó irányba mozdult. A következő lépés a szeptember 2-i konzultáció; addig a három aktuális heti lépés marad érvényben. Ez a szöveg tervezet, jóváhagyás után kerülhet az ügyfélhez.`,
    };
    return map[operation] || map.patient_summary;
  }

  /* ------------------------------- router ----------------------------- */

  function jsonResponse(payload, ok = true, status = 200) {
    return { ok, status, json: async () => payload };
  }

  function sseResponse(events) {
    const encoder = new TextEncoder();
    let index = 0;
    return {
      ok: true,
      status: 200,
      json: async () => ({}),
      body: {
        getReader() {
          return {
            async read() {
              if (index >= events.length) return { done: true, value: undefined };
              await new Promise((r) => setTimeout(r, 90));
              const event = events[index++];
              return { done: false, value: encoder.encode(`event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`) };
            },
            releaseLock() {},
            cancel() { index = events.length; return Promise.resolve(); },
          };
        },
      },
    };
  }

  async function route(rawPath, options) {
    const [path] = String(rawPath).split('?');
    const query = new URLSearchParams(String(rawPath).split('?')[1] || '');
    const method = (options.method || 'GET').toUpperCase();
    let body = {};
    try { body = options.body ? JSON.parse(options.body) : {}; } catch (_) { body = {}; }

    if (path === '/api/longevity/member/bootstrap') {
      return jsonResponse({ success: true, state: member, ai: AI_ENABLED });
    }

    if (path === '/api/longevity/member/state' && method === 'POST') {
      if (body.type === 'step') {
        const step = member.steps.find((s) => s.id === body.stepId);
        if (step) { step.status = body.completed ? 'complete' : 'available'; step.completed_at = body.completed ? iso(Date.now()) : null; }
        persist();
        return jsonResponse({ success: true });
      }
      if (body.type === 'checkin') {
        member.checkins.unshift({ id: `c-${Date.now()}`, journey_id: 'j1', due_at: iso(Date.now()), completed_at: iso(Date.now()), responses: { energy: body.energy }, clinician_status: 'unreviewed' });
        persist();
        return jsonResponse({ success: true });
      }
      if (body.type === 'question') {
        const row = { id: `q-${Date.now()}`, question: body.question, selected: true, created_at: iso(Date.now()) };
        member.questions.push(row);
        persist();
        return jsonResponse({ success: true, result: [row] });
      }
      if (body.type === 'question-selection') {
        const row = member.questions.find((q) => q.id === body.questionId);
        if (row) row.selected = Boolean(body.selected);
        persist();
        return jsonResponse({ success: true });
      }
      return jsonResponse({ error: 'Ismeretlen művelet.', code: 'INVALID_ACTION' }, false, 400);
    }

    if (path === '/api/longevity/codex/status') return jsonResponse(AI_ENABLED);
    if (path === '/api/longevity/codex/connect' && method === 'POST') return jsonResponse({ verificationUrl: 'https://longevity.example/connect', userCode: 'MINTA' });
    if (path === '/api/longevity/codex/disconnect' && method === 'POST') return jsonResponse({ success: true });

    if (path === '/api/longevity/codex/chat' && method === 'POST') {
      const answer = memberAnswer(body.question);
      const parts = answer.match(/[^.!?]+[.!?]*\s*/g) || [answer];
      const events = [{ event: 'status', data: { message: 'A saját rekordjaid biztonságos feldolgozása folyamatban' } }];
      for (const part of parts) events.push({ event: 'delta', data: { text: part } });
      events.push({ event: 'done', data: { sources: SOURCES, maskedCount: 0 } });
      return sseResponse(events);
    }

    if (path === '/api/longevity/codex/consultation-summary' && method === 'POST') {
      return jsonResponse({
        answer: 'Felkészülési összefoglaló — Kovács Andrea, 2026. szeptember 2.\n\nVáltozások a kiinduló méréshez képest: alvásidő 6 óra 42 perc → 7 óra 9 perc, VO₂ max 39 → 43 ml/kg/perc, energiaszint 3/5 → 4/5. A testösszetétel stabil.\n\nElvégzett lépések: 3 mérföldkő kész, heti aktivitás 82%.\n\nSaját kérdések: az alvási trend értelmezése; a jelenlegi aerob fókusz fenntartása.\n\nEz forrásjelölt összefoglaló a konzultációhoz, nem tartalmaz diagnózist vagy kezelési javaslatot.',
        sources: SOURCES,
      });
    }

    if (path === '/api/longevity/clinic/bootstrap') return jsonResponse({ dashboard: CLINIC_DASHBOARD, ai: AI_ENABLED });
    if (path === '/api/longevity/clinic/patient') return jsonResponse({ state: clinicPatientState(query.get('memberId')) });
    if (path === '/api/longevity/clinic/codex/status') return jsonResponse(AI_ENABLED);
    if (path === '/api/longevity/clinic/codex/connect' && method === 'POST') return jsonResponse({ verificationUrl: 'https://longevity.example/connect', userCode: 'MINTA' });
    if (path === '/api/longevity/clinic/codex/disconnect' && method === 'POST') return jsonResponse({ success: true });

    if (path === '/api/longevity/clinic/codex/copilot' && method === 'POST') {
      if (body.action === 'approve') return jsonResponse({ success: true, status: 'approved' });
      return jsonResponse({ answer: clinicDraft(body.operation, body.memberId), sources: SOURCES, maskedCount: 3, draftId: `d-${Date.now()}` });
    }

    return jsonResponse({ error: 'Ez a művelet a nyilvános bemutatóban nem érhető el.', code: 'DEMO_UNAVAILABLE' }, false, 404);
  }

  window.LongevityNative = {
    request: (path, options = {}) => route(path, options),
    openExternal: async (url) => { window.open(url, '_blank', 'noopener,noreferrer'); },
  };

  /* ----------------------------- jelzősáv ----------------------------- */

  function mountBanner() {
    const main = document.querySelector('#main-content');
    if (!main || document.querySelector('[data-demo-banner]')) return;
    let dismissed = false;
    try { dismissed = localStorage.getItem('lj-longevity-demo-banner') === 'off'; } catch (_) {}
    if (dismissed) return;
    const bar = document.createElement('div');
    bar.dataset.demoBanner = '';
    bar.setAttribute('role', 'note');
    bar.style.cssText = 'display:flex;gap:.75rem;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 1.5rem;padding:.7rem .95rem;border:1px solid var(--color-border,#e2e5e1);border-left:3px solid var(--color-accent-strong,#52715b);border-radius:var(--r-default,8px);background:var(--color-surface,#fff);font:500 13px/1.45 "Geist",system-ui,sans-serif;color:var(--color-foreground,#1a1d1b)';
    const text = document.createElement('span');
    text.textContent = 'Nyilvános bemutató mintaadatokkal, minden gomb és folyamat kipróbálható. A módosításaid csak a saját böngésződben maradnak.';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Értem';
    close.style.cssText = 'flex:none;padding:.32rem .8rem;border:1px solid var(--color-border,#d5d3ce);border-radius:6px;background:transparent;color:inherit;font:inherit;cursor:pointer';
    close.addEventListener('click', () => { bar.remove(); try { localStorage.setItem('lj-longevity-demo-banner', 'off'); } catch (_) {} });
    bar.append(text, close);
    main.insertBefore(bar, main.firstChild);
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', mountBanner);
  else mountBanner();

  /* --------- klinika: a clinic.js által nem frissített statikus blokkok --------
   * A clinic.js csak a fejlécet és az Ügyfelek-tábla sorait rendeli újra. A
   * clinic-home KPI-kártyái, a „Figyelmet igénylő ügyfelek" tábla és az Ügyfelek
   * nézet alcíme a sablonból maradt (128 ügyfél stb.), ami ellentmond a bemutató
   * 10 fős kohorszának. Itt hozzáigazítjuk a mintaadatokhoz. */
  function patchClinicStatics() {
    if (document.body.dataset.portal !== 'clinic') return;
    const kpis = document.querySelectorAll('[data-screen="clinic-home"] .kpi-grid .card');
    const kpiData = [
      ['AKTÍV', '10', 'a bemutató kohorszban'],
      ['ÚJRAMÉRÉS', '3', 'a következő 30 napban'],
      ['KONZULTÁCIÓ', '3', 'a közeljövőben'],
      ['UTÁNKÖVETÉS', '2', 'javasolt következő lépéssel'],
    ];
    kpis.forEach((card, i) => {
      if (!kpiData[i]) return;
      const t = card.querySelector('.card-tag'); const h = card.querySelector('h3'); const p = card.querySelector('p');
      if (t) t.textContent = kpiData[i][0];
      if (h) h.textContent = kpiData[i][1];
      if (p) p.textContent = kpiData[i][2];
    });
    const sub = document.querySelector('[data-screen="members"] .page-subtitle');
    if (sub) sub.textContent = '10 aktív profil a bemutató kohorszban.';
    const attn = document.querySelector('[data-screen="clinic-home"] .data-table-wrap tbody');
    if (attn) {
      attn.innerHTML = ''
        + '<tr><td><strong>Tóth Gábor</strong></td><td>Teljesítmény 90</td><td>Elmaradt újramérés</td><td><span class="status-pill status-alert">9 napja</span></td></tr>'
        + '<tr><td><strong>Kovács Andrea</strong></td><td>Női Longevity</td><td>Közelgő konzultáció</td><td><span class="status-pill status-current">Szept. 2.</span></td></tr>'
        + '<tr><td><strong>Szabó Péter</strong></td><td>Alapprogram</td><td>Esedékes újramérés</td><td><span class="status-pill">6 nap</span></td></tr>';
    }
  }
  function whenClinicReady() {
    if (document.querySelector('[data-member-table] tr')) return patchClinicStatics();
    const obs = new MutationObserver(() => {
      if (document.querySelector('[data-member-table] tr')) { obs.disconnect(); patchClinicStatics(); }
    });
    const target = document.querySelector('[data-member-table]');
    if (target) obs.observe(target, { childList: true });
    setTimeout(() => { obs.disconnect(); patchClinicStatics(); }, 2500);
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', whenClinicReady);
  else whenClinicReady();
})();
