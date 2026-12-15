const enhancementStyles = document.createElement('style');
enhancementStyles.textContent = `
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stat-filter {
    width: 100%;
    text-align: left;
    color: var(--text);
    cursor: pointer;
    transition: background-color .15s, border-color .15s, box-shadow .15s;
  }
  .stat-filter[aria-pressed="true"] {
    border-color: var(--accent);
    background: var(--accent2);
    box-shadow: 0 0 0 2px var(--accent);
  }
  .stat-filter:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }
  .session-description {
    grid-column: 1 / -1;
    grid-row: 3;
    margin: 4px 0 0;
    padding: 0 8px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .session[aria-expanded="true"] .content {
    grid-column: 2 / -1;
    grid-row: 1;
    padding-right: 0;
  }
  .session[aria-expanded="true"] .meta {
    grid-column: 2 / -1;
    grid-row: 2;
    margin-top: 0;
  }
  .session[aria-expanded="true"] .session-description {
    grid-column: 2 / -1;
    grid-row: 3;
    padding-right: 0;
  }
  .session-row .edit-unit {
    top: 15px;
    right: 10px;
    bottom: auto;
  }
  .session .content {
    grid-column: 2 / -1;
    grid-row: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
  }
  .session {
    grid-template-columns: 5px minmax(0, 1fr);
  }
  .session-heading {
    display: flex;
    grid-column: 1 / -1;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px 8px;
    min-width: 0;
  }
  .session-heading h3 {
    flex: 1 1 60%;
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }
  .session-heading--wrapped h3 {
    flex-basis: 100%;
  }
  .session-heading .km {
    flex: 0 0 auto;
    margin-right: 40px;
    align-self: center;
  }
  .session-heading--wrapped .km {
    flex-basis: calc(100% - 40px);
    margin-right: 40px;
  }
  .session .meta {
    grid-column: 1 / -1;
    width: 100%;
    margin-top: 4px;
  }
  .session[aria-expanded="true"] .session-heading {
    grid-column: 1 / -1;
  }
  .session[aria-expanded="true"] .meta {
    padding-right: 0;
  }
  .week[hidden],
  .day-row[hidden],
  .session-row[hidden] {
    display: none !important;
  }
  .plan-management-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
    margin-bottom: 14px;
  }
  .plan-management-actions .btn {
    min-width: 0;
    min-height: 46px;
    margin: 0;
    padding: 9px;
  }
  .plan-management-actions button:nth-child(2) {
    font-size: 12px;
    letter-spacing: -.02em;
    white-space: nowrap;
  }
  .plan-list[hidden] {
    display: none;
  }
  .merge-panel {
    margin: 0 0 14px;
    padding: 14px;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--bg);
  }
  .merge-panel[hidden] {
    display: none;
  }
  .merge-plan-options {
    display: grid;
    gap: 8px;
    margin: 12px 0;
  }
  .merge-plan-option {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 11px;
    background: var(--card);
    overflow-wrap: anywhere;
  }
  .merge-plan-option input {
    flex: none;
    width: 18px;
    height: 18px;
    accent-color: var(--accent);
  }
  .merge-panel .field {
    min-width: 0;
  }
  .merge-panel .status {
    margin-bottom: 8px;
  }
  @media (max-width: 520px) {
    .session-heading .km {
      margin-right: 36px;
    }
  }
`;
document.head.append(enhancementStyles);

const selectedStatFilters = new Set();
const statDefinitions = [
  { key: 'runs', label: 'Laufeinheiten', matches: isRun },
  { key: 'distance', label: 'Lauf-km', matches: isRun },
  { key: 'rest', label: 'Ruhetage', matches: isRestDay },
  { key: 'units', label: 'Einheiten gesamt', matches: entry => !isRestDay(entry) }
];

const matchesSelectedStats = entry => !selectedStatFilters.size
  || statDefinitions.some(({ key, matches }) => selectedStatFilters.has(key) && matches(entry));

function applyDisplayEnhancements() {
  document.querySelectorAll('#weekSummary .stats, #allSummary .stats').forEach(stats => {
    const values = new Map([...stats.children].map(card => [
      card.querySelector('span')?.textContent.trim(),
      card.querySelector('strong')?.textContent ?? ''
    ]));
    const buttons = statDefinitions.map(({ key, label }) => {
      let button = stats.querySelector(`.stat-filter[data-stat-filter="${key}"]`);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'stat stat-filter';
        button.dataset.statFilter = key;
        const value = values.get(label);
        button.innerHTML = `<strong>${esc(value)}</strong><span>${label}</span>`;
      }
      button.setAttribute('aria-pressed', String(selectedStatFilters.has(key)));
      return button;
    });
    stats.replaceChildren(...buttons);
  });

  document.querySelectorAll('.session').forEach(session => {
    const description = session.querySelector('.session-description');
    if (description && description.parentElement !== session) session.append(description);

    const meta = session.querySelector('.meta');
    const content = session.querySelector('.content');
    let heading = content?.querySelector('.session-heading');
    if (content && !heading) {
      heading = document.createElement('div');
      heading.className = 'session-heading';
      const title = content.querySelector('h3');
      const metrics = session.querySelector('.km');
      if (title) heading.append(title);
      if (metrics) heading.append(metrics);
      content.prepend(heading);
    }
    if (heading) updateSessionHeadingLayout(session, heading);
    if (meta && content && session.getAttribute('aria-expanded') === 'true') {
      session.append(meta);
    } else if (meta && content && meta.parentElement !== content) {
      content.append(meta);
    }

    const editButton = session.closest('.session-row')?.querySelector('.edit-unit');
    if (editButton && !editButton.hidden) alignEditButton(session, editButton);
  });

  document.querySelectorAll('#weekList, #allList').forEach(host => {
    let visibleCount = 0;
    host.querySelectorAll('.week').forEach(week => {
      let weekCount = 0;
      let weekKm = 0;
      week.querySelectorAll('.session-row').forEach(row => {
        const session = row.querySelector('.session');
        const entry = data[Number(session?.dataset.entryIndex)];
        const visible = Boolean(entry && matchesSelectedStats(entry));
        row.hidden = !visible;
        if (visible) {
          weekCount++;
          visibleCount++;
          if (isRun(entry)) weekKm += distance(entry);
        }
      });
      week.querySelectorAll('.day-row').forEach(day => {
        day.hidden = ![...day.querySelectorAll('.session-row')].some(row => !row.hidden);
      });
      week.hidden = weekCount === 0;
      const total = week.querySelector('.week-total');
      if (total) total.textContent = `${weekKm.toLocaleString('de-DE')} km`;
    });

    host.querySelector('.filter-empty')?.remove();
    if (selectedStatFilters.size && visibleCount === 0) {
      host.querySelectorAll('.week, .empty').forEach(node => node.remove());
      const empty = document.createElement('div');
      empty.className = 'empty filter-empty';
      empty.textContent = 'Für diese Filterauswahl sind keine Einheiten vorhanden.';
      host.append(empty);
    }
  });
}

function alignEditButton(session, editButton) {
  const metrics = session.querySelector('.km');
  const heading = session.querySelector('.session-heading');
  const metric = metrics?.querySelector('.metric');
  if (!metric && !heading) return;
  const targetBounds = (metric || heading).getBoundingClientRect();
  const rowBounds = session.closest('.session-row').getBoundingClientRect();
  const top = !metric && heading.classList.contains('session-heading--wrapped')
    ? targetBounds.bottom - rowBounds.top + 5
    : targetBounds.top - rowBounds.top + (targetBounds.height - editButton.offsetHeight) / 2;
  editButton.style.top = `${top}px`;
}

function updateSessionHeadingLayout(session, heading = session.querySelector('.session-heading')) {
  const title = heading?.querySelector('h3');
  if (!title || !heading.clientWidth) return;

  const probe = title.cloneNode(false);
  probe.textContent = title.textContent;
  Object.assign(probe.style, {
    position: 'fixed',
    visibility: 'hidden',
    width: 'max-content',
    maxWidth: 'none',
    whiteSpace: 'nowrap',
    flex: 'none',
    fontFamily: getComputedStyle(title).fontFamily,
    fontSize: getComputedStyle(title).fontSize,
    fontWeight: getComputedStyle(title).fontWeight,
    letterSpacing: getComputedStyle(title).letterSpacing
  });
  document.body.append(probe);
  const titleWidth = probe.getBoundingClientRect().width;
  probe.remove();

  const metrics = heading.querySelector('.km');
  const metricsWidth = metrics ? metrics.getBoundingClientRect().width + 48 : 0;
  heading.classList.toggle('session-heading--wrapped', titleWidth + metricsWidth > heading.clientWidth);

  const editButton = session.closest('.session-row')?.querySelector('.edit-unit');
  if (editButton && !editButton.hidden) alignEditButton(session, editButton);
}

const originalRenderWithSessionState = render;
render = function() {
  originalRenderWithSessionState();
  applyDisplayEnhancements();
};

document.addEventListener('click', event => {
  const stat = event.target.closest('.stat-filter');
  if (!stat) return;
  const key = stat.dataset.statFilter;
  if (selectedStatFilters.has(key)) selectedStatFilters.delete(key);
  else selectedStatFilters.add(key);
  render();
});

const importButton = $('#importBtn');
importButton.textContent = '＋ Importieren';
const managementButtons = document.createElement('div');
managementButtons.className = 'plan-management-actions';
importButton.before(managementButtons);
managementButtons.append(importButton);
importButton.classList.remove('plan-import');
const mergeButton = document.createElement('button');
mergeButton.className = 'btn primary';
mergeButton.type = 'button';
mergeButton.textContent = 'Zusammenführen';
managementButtons.append(mergeButton);

const mergePanel = document.createElement('section');
mergePanel.className = 'merge-panel';
mergePanel.id = 'mergePanel';
mergePanel.hidden = true;
mergePanel.innerHTML = `
  <div class="field">
    <label for="mergePlanName">Name des neuen Trainingsplans</label>
    <input class="input" id="mergePlanName" maxlength="80" autocomplete="off" placeholder="z. B. Kombinierter Trainingsplan">
  </div>
  <div class="merge-plan-options" id="mergePlanOptions"></div>
  <div class="status" id="mergeStatus" aria-live="polite"></div>
  <button class="btn primary" id="saveMergedPlan" type="button">Speichern</button>
`;
$('#planList').before(mergePanel);

let mergeMode = false;
let mergeSelection = new Set();

function refreshMergeOptions() {
  const host = $('#mergePlanOptions');
  host.innerHTML = plans.length
    ? plans.map(plan => `<label class="merge-plan-option"><input type="checkbox" value="${esc(plan.id)}" ${mergeSelection.has(plan.id) ? 'checked' : ''}><span>${esc(plan.name)}</span></label>`).join('')
    : '<div class="empty">Keine Trainingspläne vorhanden.</div>';
}

function updateMergeMode() {
  mergePanel.hidden = !mergeMode;
  $('#planList').hidden = mergeMode;
  mergeButton.textContent = mergeMode ? 'Abbrechen' : 'Zusammenführen';
  mergeButton.setAttribute('aria-expanded', String(mergeMode));
  if (mergeMode) refreshMergeOptions();
}

function mergePlanEntries(sourcePlans) {
  const restDates = new Set();
  const uniqueRestDays = sourcePlans.flatMap(plan => plan.entries).filter(entry => {
    if (!isRestDay(entry)) return true;
    if (restDates.has(entry.datum)) return false;
    restDates.add(entry.datum);
    return true;
  });
  return addMissingRestDays(uniqueRestDays);
}

const originalRefreshPlanList = refreshPlanList;
refreshPlanList = function() {
  originalRefreshPlanList();
  refreshMergeOptions();
};

mergeButton.addEventListener('click', () => {
  if (mergeMode) {
    mergeMode = false;
    mergeSelection.clear();
    $('#mergePlanName').value = '';
  } else {
    mergeMode = true;
    mergeSelection.clear();
    $('#mergePlanName').value = '';
    $('#mergeStatus').textContent = '';
    $('#mergeStatus').className = 'status';
  }
  updateMergeMode();
});

$('#mergePlanOptions').addEventListener('change', event => {
  const checkbox = event.target.closest('input[type="checkbox"]');
  if (!checkbox) return;
  if (checkbox.checked) mergeSelection.add(checkbox.value);
  else mergeSelection.delete(checkbox.value);
});

const originalOpenManagePlans = $('#managePlansBtn').onclick;
$('#managePlansBtn').onclick = event => {
  mergeMode = false;
  mergeSelection.clear();
  updateMergeMode();
  originalOpenManagePlans.call(event.currentTarget, event);
};

importButton.addEventListener('click', () => {
  mergeMode = false;
  mergeSelection.clear();
});

$('#saveMergedPlan').addEventListener('click', () => {
  const status = $('#mergeStatus');
  const name = $('#mergePlanName').value.trim();
  const selectedPlans = plans.filter(plan => mergeSelection.has(plan.id));
  try {
    if (!name) throw Error('Bitte gib einen Namen für den Trainingsplan ein.');
    if (name.length > 80) throw Error('Der Planname darf höchstens 80 Zeichen lang sein.');
    if (!isUniquePlanName(name)) throw Error('Dieser Planname wird bereits verwendet. Bitte wähle einen eindeutigen Namen.');
    if (selectedPlans.length < 2) throw Error('Bitte wähle mindestens zwei Trainingspläne aus.');

    const entries = mergePlanEntries(selectedPlans);
    const mergedPlan = { id: createPlanId(), name, entries };
    const previousPlanId = activePlanId;
    plans = [...plans, mergedPlan];
    activePlanId = mergedPlan.id;
    data = entries;
    try {
      persistPlans();
    } catch (error) {
      plans = plans.filter(plan => plan.id !== mergedPlan.id);
      activePlanId = previousPlanId;
      data = selectedPlan()?.entries ?? [];
      throw error;
    }

    mergeMode = false;
    mergeSelection.clear();
    $('#managePlansDialog').close();
    refreshPlanSelector();
    refreshPlanList();
    updateTrainingEffects();
    updateSports();
    render();
  } catch (error) {
    status.className = 'status bad';
    status.textContent = error.message || 'Der neue Trainingsplan konnte nicht gespeichert werden.';
  }
});

document.addEventListener('click', event => {
  const session = event.target.closest('.session');
  if (!session) return;
  const meta = session.querySelector('.meta');
  const content = session.querySelector('.content');
  if (!meta || !content) return;
  if (session.getAttribute('aria-expanded') === 'true') session.append(meta);
  else content.append(meta);
  requestAnimationFrame(() => {
    const editButton = session.closest('.session-row')?.querySelector('.edit-unit');
    if (editButton && !editButton.hidden) alignEditButton(session, editButton);
  });
});

addEventListener('resize', () => {
  document.querySelectorAll('.session').forEach(session => {
    updateSessionHeadingLayout(session);
  });
});

render();
