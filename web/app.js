const $ = (id) => document.getElementById(id);
const state = { tables: [], selected: null, rows: [], loading: false };
const showToast = (message) => { const node = $('toast'); node.textContent = message; node.classList.add('show'); setTimeout(() => node.classList.remove('show'), 3000); };
async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Permintaan gagal.');
  return payload;
}
function setConnection(ready, label) {
  $('connectionText').textContent = label;
  $('footerStatus').textContent = label;
  $('statusLed').style.background = ready ? '#38a077' : '#dc8065';
  $('statusLed').style.boxShadow = ready ? '0 0 0 3px #e3f2e8' : '0 0 0 3px #fae9e2';
}
async function loadTables() {
  $('tableState').className = 'state-message';
  $('tableState').textContent = 'Menghubungkan ke Neon…';
  $('tableWrap').hidden = true;
  $('tableSelect').innerHTML = '<option value="">Memuat tabel…</option>';
  try {
    const result = await api('/api/tables');
    state.tables = result.tables || [];
    $('tableCount').textContent = result.count;
    setConnection(true, 'Neon terhubung');
    if (!state.tables.length) {
      $('tableSelect').innerHTML = '<option value="">Belum ada tabel</option>';
      $('tableState').textContent = 'Database terhubung, tetapi belum ada tabel yang dapat ditampilkan. Tambahkan tabel pada proyek Neon odoo-db, lalu muat ulang.';
      $('tableMeta').textContent = 'Tidak ada tabel';
      return;
    }
    $('tableSelect').innerHTML = '<option value="">Pilih tabel…</option>' + state.tables.map((t, i) => `<option value="${i}">${escapeHTML(t.schema)}.${escapeHTML(t.name)}</option>`).join('');
    $('tableState').textContent = 'Pilih tabel dari daftar untuk memuat baris data.';
    $('tableMeta').textContent = `${state.tables.length} tabel tersedia`;
  } catch (error) {
    setConnection(false, 'Neon belum tersambung');
    $('tableCount').textContent = '—';
    $('tableSelect').innerHTML = '<option value="">Tidak dapat memuat</option>';
    $('tableState').className = 'state-message error';
    $('tableState').textContent = error.message;
  }
  $('rowCount').textContent = '—';
  $('askBtn').disabled = true;
}
async function loadRows() {
  const option = $('tableSelect').value;
  if (option === '') { state.selected = null; $('askBtn').disabled = true; $('selectedContext').textContent = 'Pilih tabel untuk memulai'; $('tableWrap').hidden = true; $('tableState').hidden = false; $('tableState').textContent = 'Pilih tabel dari daftar untuk memuat baris data.'; $('rowCount').textContent = '—'; return; }
  const table = state.tables[Number(option)];
  if (!table) return;
  state.selected = table;
  $('schemaTag').textContent = table.schema.toUpperCase() + ' SCHEMA';
  $('tableState').hidden = false;
  $('tableState').className = 'state-message';
  $('tableState').textContent = `Memuat ${table.name}…`;
  $('tableWrap').hidden = true;
  $('askBtn').disabled = true;
  try {
    const params = new URLSearchParams({ schema: table.schema, table: table.name, limit: $('limitSelect').value });
    const result = await api(`/api/table?${params}`);
    state.rows = result.rows || [];
    renderTable(result);
    $('selectedContext').textContent = `${table.schema}.${table.name} · hingga 25 baris ke Gemini`;
    $('askBtn').disabled = false;
  } catch (error) {
    $('tableState').className = 'state-message error';
    $('tableState').textContent = error.message;
    $('rowCount').textContent = '—';
    showToast(error.message);
  }
}
function renderTable(result) {
  const head = $('dataTable').querySelector('thead');
  const body = $('dataTable').querySelector('tbody');
  head.innerHTML = `<tr>${result.columns.map(c => `<th>${escapeHTML(c)}</th>`).join('')}</tr>`;
  if (!result.rows.length) {
    body.innerHTML = `<tr><td class="empty-row" colspan="${Math.max(result.columns.length, 1)}">Tabel ini belum memiliki baris data.</td></tr>`;
  } else {
    body.innerHTML = result.rows.map(row => `<tr>${result.columns.map(c => `<td title="${escapeHTML(formatValue(row[c]))}">${escapeHTML(formatValue(row[c]))}</td>`).join('')}</tr>`).join('');
  }
  $('tableState').hidden = true;
  $('tableWrap').hidden = false;
  $('rowCount').textContent = result.count;
  $('tableMeta').textContent = `${result.count} baris dimuat · batas ${$('limitSelect').value}`;
}
function formatValue(value) { if (value === null || value === undefined) return 'NULL'; if (typeof value === 'object') return JSON.stringify(value); return String(value); }
function escapeHTML(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
async function askGemini() {
  if (!state.selected) { showToast('Pilih tabel terlebih dahulu.'); return; }
  const question = $('questionInput').value.trim();
  if (!question) { showToast('Tulis pertanyaan terlebih dahulu.'); $('questionInput').focus(); return; }
  $('askBtn').disabled = true;
  $('askBtn').innerHTML = 'Menganalisis…';
  $('answerBox').hidden = false;
  $('answerText').textContent = 'Gemini sedang membaca konteks data yang dipilih…';
  try {
    const result = await api('/api/ask', { method: 'POST', body: JSON.stringify({ schema: state.selected.schema, table: state.selected.name, question }) });
    $('answerText').textContent = result.answer;
  } catch (error) {
    $('answerText').textContent = error.message;
  } finally {
    $('askBtn').disabled = false;
    $('askBtn').innerHTML = 'Tanyakan <span>↗</span>';
  }
}
$('tableSelect').addEventListener('change', loadRows);
$('limitSelect').addEventListener('change', () => { if (state.selected) loadRows(); });
$('loadBtn').addEventListener('click', loadRows);
$('refreshBtn').addEventListener('click', loadTables);
$('askBtn').addEventListener('click', askGemini);
$('questionInput').addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') askGemini(); });
document.querySelectorAll('.suggestion').forEach(button => button.addEventListener('click', () => { $('questionInput').value = button.dataset.question; $('questionInput').focus(); }));
loadTables();
