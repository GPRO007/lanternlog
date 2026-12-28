'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const key = 'lanternlog.v1';
  const form = $('form');
  const field = name => form.elements.namedItem(name);
  const detail = $('detail');
  const {stages, outcomes, networks, setups} = Journal;
  const records = () => sample ? examples : saved;
  const dateLabel = date => new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function icon(id) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  }

  function button(label, fn, glyph, cls) {
    const b = el('button', label, cls);
    b.type = 'button';
    if (glyph) b.prepend(icon(glyph));
    b.onclick = fn;
    return b;
  }

  function options(select, choices) {
    for (const [value, label] of Object.entries(choices)) select.add(new Option(label, value));
  }

  let messageTimer;
  function notify(message) {
    clearTimeout(messageTimer);
    $('notice').textContent = message;
    $('notice').hidden = false;
    messageTimer = setTimeout(() => { $('notice').hidden = true; }, 4800);
  }

  function warn(message) {
    $('storage').hidden = false;
    $('storage').textContent = message;
  }

  let saved = [];
  let previous = null;
  let persistent = true;
  try {
    previous = localStorage.getItem(key);
    if (previous !== null) saved = Journal.parse(previous);
  } catch {
    persistent = false;
    warn('Browser storage is unavailable or unreadable. New records stay in this tab only. Export a JSON backup before closing it.');
  }

  let sample = !saved.length;
  let selected = 0;
  let peer = null;
  let editIndex = null;

  function commit(next, index = 0) {
    const json = Journal.serialize(next);
    if (persistent) {
      if (localStorage.getItem(key) !== previous) {
        throw new Error('Storage changed in another tab. Back up your records and reload before editing.');
      }
      try {
        localStorage.setItem(key, json);
        previous = json;
      } catch {
        persistent = false;
        warn('Cannot write to browser storage. Changes now live only in this tab. Export a JSON backup before leaving.');
      }
    }
    saved = next;
    select(false, index);
  }

  function select(isSample, index = 0, resetFilter = true) {
    sample = isSample;
    selected = index;
    peer = null;
    if (resetFilter) $('filter').value = '';
    $('filter').hidden = records().length < 5;
    $('count').textContent = saved.length;
    $('personal').setAttribute('aria-pressed', !sample);
    $('sample').setAttribute('aria-pressed', sample);
    $('source').textContent = sample
      ? 'Moonpost is fictional. These two examples stay separate from your records.'
      : 'Your journal stays in this browser. Export a JSON copy to move it to another device.';
    $('backup').hidden = sample || !saved.length;
    renderList();
    renderDetail();
  }

  function renderList() {
    const list = $('list');
    const query = $('filter').value.trim().toLowerCase();
    list.replaceChildren();
    records().forEach((r, i) => {
      if (![r.title, r.device, r.version, r.date, setups[r.setup]].join(' ').toLowerCase().includes(query)) return;
      const card = button('', () => {
        select(sample, i, false);
        if (window.matchMedia('(max-width: 760px)').matches) detail.focus();
        else $('list').querySelector('[aria-pressed="true"]').focus({preventScroll: true});
      }, null, 'entry');
      card.setAttribute('aria-pressed', selected === i);
      const mark = el('span', undefined, 'mark');
      mark.append(icon('cartridge'));
      const info = el('span');
      info.append(el('strong', r.title), el('span', setups[r.setup] + ' · ' + networks[r.network]),
        el('small', dateLabel(r.date)));
      card.append(mark, info);
      list.append(card);
    });
    if (!list.childElementCount) list.append(el('p', query ? 'No matching records.' : 'No records yet.'));
  }

  function badge(status) {
    const node = el('span', outcomes[status], 'badge ' + status);
    node.prepend(icon(({pass: 'check', blocked: 'stop', unknown: 'minus', na: 'minus'})[status]));
    return node;
  }

  function infoRow(parent, name, ...values) {
    const row = el('div', undefined, 'row');
    row.append(el('span', name));
    for (const value of values) row.append(typeof value === 'string' ? el('span', value) : value);
    parent.append(row);
    return row;
  }

  function renderSingle(r) {
    const meta = el('dl');
    for (const [label, value] of [
      ['Device', r.device || 'Unknown'], ['Installation', setups[r.setup]], ['Network', networks[r.network]],
    ]) {
      const pair = el('div');
      pair.append(el('dt', label), el('dd', value));
      meta.append(pair);
    }
    const checks = el('div', undefined, 'checks');
    for (const [k, label] of Object.entries(stages)) infoRow(checks, label, badge(r.results[k]));
    detail.append(meta, el('h3', 'Checkpoints'), checks);
    if (r.notes) {
      const notes = el('section', undefined, 'notes');
      const heading = el('h3', 'Field notes');
      heading.prepend(icon('note'));
      notes.append(heading, el('p', r.notes));
      detail.append(notes);
    }
    if (r.sha256) {
      const file = el('details');
      file.append(el('summary', 'File fingerprint · ' + r.bytes.toLocaleString('en-GB') + ' bytes'),
        el('code', 'SHA-256 · ' + r.sha256));
      detail.append(file);
    }
  }

  function renderComparison(a, b, others) {
    const picker = el('select');
    picker.setAttribute('aria-label', 'Compare with another record');
    for (const i of others) {
      const other = records()[i];
      const label = [dateLabel(other.date), setups[other.setup], networks[other.network], other.version,
        other.device, '#' + (i + 1)].filter(Boolean).join(' · ');
      picker.add(new Option(label, i, false, peer === i));
    }
    picker.onchange = () => {
      peer = Number(picker.value);
      renderDetail();
      detail.querySelector('select').focus();
    };
    const differences = Journal.compare(a, b);
    const changed = differences.filter(row => row.kind === 'changed').length;
    const table = el('div', undefined, 'comparison');
    infoRow(table, 'Conditions', 'Selected', 'Compared');
    const fingerprint = r => r.sha256 ? r.sha256.slice(0, 12) + '…' : 'Unknown';
    for (const [label, getter] of [
      ['Date', r => dateLabel(r.date)], ['Version', r => r.version || 'Unknown'],
      ['Device', r => r.device || 'Unknown'], ['Install', r => setups[r.setup]],
      ['Network', r => networks[r.network]],
    ]) {
      const row = infoRow(table, label, getter(a), getter(b));
      if (getter(a) !== getter(b)) row.classList.add('different');
    }
    if (a.sha256 || b.sha256) {
      const row = infoRow(table, 'SHA-256', fingerprint(a), fingerprint(b));
      if (a.sha256 !== b.sha256) row.classList.add('different');
      row.title = [a.sha256, b.sha256].join(' / ');
    }
    for (const {key, left, right, kind} of differences) {
      const row = infoRow(table, stages[key], badge(left), badge(right));
      row.classList.add(kind);
      if (kind === 'coverage') row.firstChild.append(el('small', 'Coverage only'));
    }
    detail.append(el('h3', 'Compare with'), picker, table, el('p',
      changed + (changed === 1 ? ' outcome differs.' : ' outcomes differ.') +
      ' Only Works vs. Blocked counts. Untested and inapplicable steps affect coverage only.', 'hint'));
    if (a.notes || b.notes) {
      const notes = el('section', undefined, 'notes');
      notes.append(el('h3', 'Selected record'), el('p', a.notes || 'No notes.'),
        el('h3', 'Compared record'), el('p', b.notes || 'No notes.'));
      detail.append(notes);
    }
  }

  function renderDetail() {
    detail.replaceChildren();
    const r = records()[selected];
    if (!r) {
      detail.append(el('h2', 'Start a field record'), el('p',
        'Have a file but no test device yet? Save its fingerprint now and leave the checkpoints untested.'),
        button('New record', () => openEditor(), 'plus', 'primary'));
      return;
    }
    const others = records().map((_, i) => i).filter(i =>
      i !== selected && records()[i].title.toLowerCase() === r.title.toLowerCase());
    const bar = el('div', undefined, 'heading');
    const head = el('div');
    head.append(el('div', (sample ? 'Example' : 'Record') + ' ' + String(selected + 1).padStart(2, '0')
      + '  /  ' + dateLabel(r.date), 'eyebrow'));
    const title = el('h2', r.title);
    if (r.version) title.append(el('small', r.version));
    head.append(title);
    const actions = el('div', undefined, 'controls');
    if (!sample && peer === null) actions.append(button('Edit', () => openEditor(selected), 'edit', 'quiet'));
    if (others.length) {
      actions.append(button(peer === null ? 'Compare' : 'Close comparison', () => {
        peer = peer === null ? others[0] : null;
        renderDetail();
        detail.querySelector('.controls button:last-child').focus();
      }, peer === null ? 'compare' : 'close'));
    }
    bar.append(head, actions);
    detail.append(bar);
    if (peer === null) renderSingle(r);
    else renderComparison(r, records()[peer], others);
    const tools = el('div', undefined, 'reports');
    if (!sample && peer === null) {
      tools.append(button('New test for this game', () => openEditor(null, r), 'plus', 'quiet'));
    }
    const toExport = peer === null ? [r] : [r, records()[peer]];
    tools.append(button('Markdown report', () => download('report.md', Journal.markdown(toExport, sample)), 'down', 'quiet'));
    if (!sample) tools.append(button('JSON', () => download('records.json', Journal.serialize(toExport)), 'down', 'quiet'));
    detail.append(tools);
  }

  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], {
      type: name.endsWith('.json') ? 'application/json' : 'text/markdown;charset=utf-8',
    }));
    const anchor = el('a');
    anchor.download = 'lanternlog-' + name;
    anchor.href = url;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function today() {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  options(field('setup'), setups);
  options(field('network'), networks);
  for (const [key, name] of Object.entries(stages)) {
    const label = el('label', name);
    const input = el('select');
    input.name = key;
    options(input, outcomes);
    label.append(input);
    $('inputs').append(label);
  }

  let identity;
  let job = 0;
  function showIdentity(value) {
    identity = value;
    $('digest').textContent = value.sha256 ? value.sha256 + ' · ' + value.bytes + ' bytes' : '';
    $('forget').hidden = !value.sha256;
    $('save').disabled = false;
  }

  function openEditor(index = null, base = null) {
    editIndex = index;
    const record = index === null ? null : saved[index];
    const source = record || base;
    form.reset();
    $('editorTitle').textContent = record ? 'Edit record' : 'New record';
    $('remove').hidden = !record;
    $('formError').hidden = true;
    for (const key of ['title', 'version', 'device']) field(key).value = source?.[key] || '';
    field('date').value = record?.date || today();
    field('notes').value = record?.notes || '';
    for (const key of ['network', 'setup']) field(key).value = record?.[key] || 'unknown';
    for (const key of Object.keys(stages)) field(key).value = record?.results[key] || 'unknown';
    showIdentity({sha256: record?.sha256 || '', bytes: record?.bytes ?? null});
    $('attachment').open = !!record?.sha256;
    $('editor').showModal();
    $('editor').scrollTop = 0;
  }

  function formError(error) {
    $('formError').textContent = error.message;
    $('formError').hidden = false;
    $('formError').scrollIntoView({block: 'nearest'});
  }

  $('editor').onclose = () => { job++; };
  $('binary').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    const current = ++job;
    $('save').disabled = true;
    $('formError').hidden = true;
    $('digest').textContent = 'Calculating SHA-256…';
    $('forget').hidden = true;
    try {
      const value = await Journal.fingerprint(file);
      if (current === job) showIdentity(value);
    } catch (error) {
      if (current !== job) return;
      showIdentity(identity);
      formError(error);
    } finally {
      if (current === job) $('binary').value = '';
    }
  };
  $('forget').onclick = () => showIdentity({sha256: '', bytes: null});

  form.onsubmit = event => {
    event.preventDefault();
    if ($('save').disabled) return;
    try {
      const data = Object.fromEntries(new FormData(form));
      const results = {};
      for (const key of Object.keys(stages)) {
        results[key] = data[key];
        delete data[key];
      }
      const record = Journal.record({...data, results, ...identity});
      const next = saved.slice();
      if (editIndex === null) next.unshift(record);
      else next[editIndex] = record;
      if (new Set(next.map(r => JSON.stringify(r))).size !== next.length) {
        throw new Error('This exact record already exists. Add a note to distinguish another attempt.');
      }
      commit(next, editIndex ?? 0);
      $('editor').close();
      detail.focus();
      notify(persistent ? 'Record saved in this browser.' : 'Record held in memory. Back up before closing.');
    } catch (error) {
      formError(error);
    }
  };

  $('remove').onclick = () => {
    $('confirmText').textContent = saved[editIndex].title + ' · ' + saved[editIndex].date + '. This cannot be undone.';
    $('confirm').showModal();
  };
  $('delete').onclick = () => {
    $('confirm').close();
    try {
      commit(saved.filter((_, i) => i !== editIndex));
      $('editor').close();
      notify('Record deleted.');
    } catch (error) {
      formError(error);
    }
  };
  $('file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    $('import').disabled = true;
    try {
      if (file.size > Journal.maxImport) throw new Error('The JSON file exceeds 8 MiB.');
      const incoming = Journal.parse(await file.text());
      if ($('editor').open) throw new Error('Finish editing, then try the import again.');
      const next = Journal.merge(saved, incoming);
      const added = next.length - saved.length;
      if (added) commit(next);
      else if (saved.length) select(false);
      notify(added + ' added · ' + (incoming.length - added) + ' duplicates skipped.');
    } catch (error) {
      notify(error.message);
    } finally {
      $('import').disabled = false;
    }
  };

  $('import').onclick = () => $('file').click();
  $('backup').onclick = () => download('backup.json', Journal.serialize(saved));
  $('guide').onclick = () => $('help').showModal();
  $('add').onclick = () => openEditor();
  $('filter').oninput = renderList;
  $('sample').onclick = () => select(true);
  $('personal').onclick = () => select(false);
  for (const btn of document.querySelectorAll('[data-close]')) {
    btn.onclick = () => btn.closest('dialog').close();
  }
  select(sample);
})();
