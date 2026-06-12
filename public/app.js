/* ===================================================================
   BANQUE ICT304 — Application front-end (vanilla JS)
   Consomme l'API REST exposée sous /api/comptes/...
   =================================================================== */

const API_BASE = '/api';

const TYPE_LABELS = {
  courant: 'Compte Courant',
  epargne: 'Compte Épargne',
  professionnel: 'Compte Professionnel',
};

const STATUT_LABELS = {
  actif: 'Actif',
  suspendu: 'Suspendu',
  ferme: 'Fermé',
};

const state = {
  currentCompteId: null,
};

/* ------------------------------------------------------------------
   Helpers
   ------------------------------------------------------------------ */

function formatAmount(value) {
  const num = Number(value);
  return num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function shortId(id) {
  if (!id) return '—';
  return id.split('-')[0];
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  let data = null;
  try { data = await res.json(); } catch (_) { /* no body */ }
  return { ok: res.ok, status: res.status, data };
}

/* ------------------------------------------------------------------
   View navigation
   ------------------------------------------------------------------ */

function showView(name) {
  document.querySelectorAll('.view').forEach((el) => el.classList.remove('is-active'));
  document.querySelectorAll('.nav__item').forEach((el) => el.classList.remove('is-active'));

  const view = document.getElementById(`view-${name}`);
  if (view) view.classList.add('is-active');

  const navItem = document.querySelector(`.nav__item[data-view="${name}"]`);
  if (navItem) navItem.classList.add('is-active');
}

document.querySelectorAll('[data-view]').forEach((el) => {
  el.addEventListener('click', () => {
    const target = el.dataset.view;
    showView(target);
    if (target === 'dashboard') loadComptes();
  });
});

/* ------------------------------------------------------------------
   DASHBOARD — liste des comptes
   ------------------------------------------------------------------ */

const comptesListEl = document.getElementById('comptesList');
const emptyStateEl = document.getElementById('emptyState');
const dashboardAlertEl = document.getElementById('dashboardAlert');
const summaryTotalEl = document.getElementById('summaryTotal');

function showAlert(el, message, type = 'error') {
  el.textContent = message;
  el.hidden = false;
  el.className = `alert alert--${type}`;
}

function hideAlert(el) {
  el.hidden = true;
}

function renderCompteRow(compte) {
  const row = document.createElement('button');
  row.className = 'ledger__row';
  row.type = 'button';
  row.addEventListener('click', () => openCompteDetail(compte.id));

  row.innerHTML = `
    <div class="ledger__name">
      <span class="ledger__titulaire">${escapeHtml(compte.titulaire)}</span>
      <span class="ledger__id">N° ${shortId(compte.id)}</span>
    </div>
    <div class="ledger__type">
      <span class="ledger__type-label">Type</span>
      ${TYPE_LABELS[compte.type] || compte.type}
    </div>
    <div class="ledger__date">
      <span class="ledger__type-label">Ouvert le</span>
      ${formatDate(compte.created_at)}
    </div>
    <div class="ledger__balance">
      ${formatAmount(compte.solde)} <span class="cur">${compte.devise}</span>
    </div>
    <span class="status-pill" data-statut="${compte.statut}">${STATUT_LABELS[compte.statut] || compte.statut}</span>
  `;

  return row;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

async function loadComptes() {
  hideAlert(dashboardAlertEl);
  comptesListEl.innerHTML = '';
  emptyStateEl.hidden = true;

  const statut = document.getElementById('filterStatut').value;
  const type = document.getElementById('filterType').value;

  const params = new URLSearchParams();
  if (statut) params.set('statut', statut);
  if (type) params.set('type', type);

  const { ok, data } = await apiRequest(`/comptes/?${params.toString()}`);

  if (!ok || !data) {
    showAlert(dashboardAlertEl, "Impossible de charger les comptes pour le moment.");
    summaryTotalEl.textContent = '—';
    return;
  }

  summaryTotalEl.textContent = data.total ?? data.comptes.length;

  if (!data.comptes || data.comptes.length === 0) {
    emptyStateEl.hidden = false;
    return;
  }

  data.comptes.forEach((compte) => {
    comptesListEl.appendChild(renderCompteRow(compte));
  });
}

document.getElementById('filterStatut').addEventListener('change', loadComptes);
document.getElementById('filterType').addEventListener('change', loadComptes);
document.getElementById('refreshBtn').addEventListener('click', loadComptes);

/* ------------------------------------------------------------------
   NOUVEAU COMPTE
   ------------------------------------------------------------------ */

const newAccountForm = document.getElementById('newAccountForm');
const newAccountMsg = document.getElementById('newAccountMsg');

newAccountForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  newAccountMsg.textContent = '';
  newAccountMsg.className = 'form__msg';

  const formData = new FormData(newAccountForm);
  const payload = {
    titulaire: formData.get('titulaire').trim(),
    type: formData.get('type'),
    devise: formData.get('devise'),
  };
  const depotInitial = formData.get('depot_initial');
  if (depotInitial) payload.depot_initial = depotInitial;

  const submitBtn = newAccountForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  const { ok, data } = await apiRequest('/comptes/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  submitBtn.disabled = false;

  if (!ok) {
    const erreurs = data?.erreurs;
    let message = "Impossible de créer le compte.";
    if (erreurs) {
      message = Object.entries(erreurs)
        .map(([field, msgs]) => `${field} : ${Array.isArray(msgs) ? msgs.join(' ') : msgs}`)
        .join(' — ');
    }
    newAccountMsg.textContent = message;
    newAccountMsg.classList.add('is-error');
    return;
  }

  newAccountMsg.textContent = `Compte créé pour ${data.titulaire}.`;
  newAccountMsg.classList.add('is-success');
  newAccountForm.reset();

  setTimeout(() => openCompteDetail(data.id), 600);
});

/* ------------------------------------------------------------------
   DÉTAIL D'UN COMPTE
   ------------------------------------------------------------------ */

const detailTitulaireEl = document.getElementById('detailTitulaire');
const detailMetaEl = document.getElementById('detailMeta');
const detailStatutEl = document.getElementById('detailStatut');
const detailSoldeEl = document.getElementById('detailSolde');
const detailDeviseEl = document.getElementById('detailDevise');
const detailIdEl = document.getElementById('detailId');
const opMsgEl = document.getElementById('opMsg');
const historyBody = document.getElementById('historyBody');
const historyEmpty = document.getElementById('historyEmpty');
const historyFilter = document.getElementById('historyFilter');

async function openCompteDetail(id) {
  state.currentCompteId = id;
  showView('detail');
  opMsgEl.hidden = true;
  historyFilter.value = '';

  await refreshCompteDetail();
  await loadHistory();
}

async function refreshCompteDetail() {
  const { ok, data } = await apiRequest(`/comptes/${state.currentCompteId}/`);

  if (!ok || !data) {
    detailTitulaireEl.textContent = 'Compte introuvable';
    detailMetaEl.textContent = data?.message || '';
    return;
  }

  detailTitulaireEl.textContent = data.titulaire;
  detailMetaEl.textContent = `${TYPE_LABELS[data.type] || data.type} · ouvert le ${formatDate(data.created_at)}`;
  detailStatutEl.textContent = STATUT_LABELS[data.statut] || data.statut;
  detailStatutEl.dataset.statut = data.statut;
  detailSoldeEl.textContent = formatAmount(data.solde);
  detailDeviseEl.textContent = data.devise;
  detailIdEl.textContent = data.id;
}

async function loadHistory() {
  const type = historyFilter.value;
  const params = new URLSearchParams();
  if (type) params.set('type', type);

  const { ok, data } = await apiRequest(`/comptes/${state.currentCompteId}/transactions/?${params.toString()}`);

  historyBody.innerHTML = '';

  if (!ok || !data || !data.transactions || data.transactions.length === 0) {
    historyEmpty.hidden = false;
    return;
  }

  historyEmpty.hidden = true;

  data.transactions.forEach((tx) => {
    const tr = document.createElement('tr');
    const isDepot = tx.type === 'depot';
    tr.innerHTML = `
      <td>${formatDate(tx.created_at)}</td>
      <td class="op-cell">
        <span class="badge ${isDepot ? 'badge--depot' : 'badge--retrait'}">${isDepot ? 'Dépôt' : 'Retrait'}</span>
      </td>
      <td>${escapeHtml(tx.description)}</td>
      <td class="num ${isDepot ? 'amount--depot' : 'amount--retrait'}">${isDepot ? '+' : '−'}${formatAmount(tx.montant)}</td>
      <td class="num">${formatAmount(tx.solde_avant)}</td>
      <td class="num">${formatAmount(tx.solde_apres)}</td>
    `;
    historyBody.appendChild(tr);
  });
}

historyFilter.addEventListener('change', loadHistory);

/* ------------------------------------------------------------------
   DÉPÔT / RETRAIT
   ------------------------------------------------------------------ */

function setupOperationForm(formEl, endpoint, successPrefix) {
  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    opMsgEl.hidden = true;

    const formData = new FormData(formEl);
    const payload = { montant: formData.get('montant') };
    const description = formData.get('description');
    if (description) payload.description = description;

    const submitBtn = formEl.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    const { ok, data } = await apiRequest(`/comptes/${state.currentCompteId}/${endpoint}/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    submitBtn.disabled = false;

    if (!ok) {
      let message = data?.message;
      if (!message && data?.erreurs) {
        message = Object.entries(data.erreurs)
          .map(([field, msgs]) => `${field} : ${Array.isArray(msgs) ? msgs.join(' ') : msgs}`)
          .join(' — ');
      }
      opMsgEl.textContent = message || "Une erreur est survenue.";
      opMsgEl.className = 'op-msg is-error';
      opMsgEl.hidden = false;
      return;
    }

    opMsgEl.textContent = data.message;
    opMsgEl.className = 'op-msg is-success';
    opMsgEl.hidden = false;

    formEl.reset();
    await refreshCompteDetail();
    await loadHistory();
  });
}

setupOperationForm(document.getElementById('depotForm'), 'depot', 'Dépôt');
setupOperationForm(document.getElementById('retraitForm'), 'retrait', 'Retrait');

/* ------------------------------------------------------------------
   INIT
   ------------------------------------------------------------------ */

loadComptes();
