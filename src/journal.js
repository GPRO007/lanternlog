// Shared by the browser and the Node test suite. No storage or DOM access here.
'use strict';

const Journal = (() => {
  const format = 'lanternlog/1';
  const limit = 250;
  const maxImport = 8 * 1024 * 1024;
  const maxFile = 128 * 1024 * 1024;
  const stages = {
    launch: 'Launch the game',
    menu: 'Reach the menu',
    play: 'Start playing',
    resume: 'Resume after closing',
  };
  const outcomes = {
    unknown: 'Untested', pass: 'Works', blocked: 'Blocked', na: 'Not applicable',
  };
  const setups = {
    fresh: 'Fresh install', existing: 'Existing install', unknown: 'Unknown setup',
  };
  const networks = { offline: 'Offline', online: 'Online', unknown: 'Unknown network' };

  function fields(obj, keys) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
        Object.keys(obj).length !== keys.length ||
        keys.some(key => !Object.hasOwn(obj, key))) {
      throw new Error('Missing or unexpected fields. Use a Lanternlog v1 export.');
    }
  }

  function string(value, label, size, required = false, multiline = false) {
    if (typeof value !== 'string' || value.length > size ||
        /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value) ||
        (!multiline && /[\n\t]/.test(value)) || (required && !value.trim())) {
      throw new Error('Check ' + label + ' (up to ' + size + ' characters).');
    }
    return value.trim();
  }

  function choice(key, options, label) {
    if (typeof key !== 'string' || !Object.hasOwn(options, key)) {
      throw new Error('Invalid choice for ' + label + '.');
    }
    return key;
  }

  function record(data) {
    fields(data, ['title', 'version', 'date', 'device', 'setup', 'network',
      'results', 'notes', 'sha256', 'bytes']);
    const date = string(data.date, 'date', 10, true);
    const parsed = new Date(date + 'T00:00:00Z');
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date) || date.startsWith('0000') ||
        !Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new Error('Use a valid calendar date (YYYY-MM-DD).');
    }
    fields(data.results, Object.keys(stages));
    const results = {};
    for (const stage of Object.keys(stages)) {
      results[stage] = choice(data.results[stage], outcomes, stages[stage]);
    }
    const {sha256, bytes} = data;
    if (typeof sha256 !== 'string' || (sha256 === '' ? bytes !== null :
      !/^[a-f0-9]{64}$/.test(sha256) || !Number.isSafeInteger(bytes) || bytes < 1)) {
      throw new Error('A file fingerprint needs a SHA-256 digest and byte count.');
    }
    return {
      title: string(data.title, 'game title', 100, true),
      version: string(data.version, 'version', 60),
      date,
      device: string(data.device, 'device', 120),
      setup: choice(data.setup, setups, 'install state'),
      network: choice(data.network, networks, 'network'),
      results,
      notes: string(data.notes, 'notes', 2000, false, true),
      sha256, bytes,
    };
  }

  function serialize(records) {
    if (records.length > limit) throw new Error('Journal full. Export a backup before removing records.');
    return JSON.stringify({format, records: records.map(record)}, null, 2);
  }

  function parse(text) {
    if (new TextEncoder().encode(text).length > maxImport) throw new Error('The JSON file exceeds 8 MiB.');
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Cannot read this file. Choose a Lanternlog JSON export.');
    }
    fields(data, ['format', 'records']);
    if (data.format !== format || !Array.isArray(data.records) || data.records.length > limit) {
      throw new Error('Expected a Lanternlog v1 export with up to 250 records.');
    }
    return data.records.map((item, index) => {
      try {
        return record(item);
      } catch (error) {
        throw new Error('Record ' + (index + 1) + '. ' + error.message);
      }
    });
  }

  // Keep different observations even when dates, devices and versions match.
  function merge(current, incoming) {
    const seen = new Set(current.map(item => JSON.stringify(record(item))));
    const additions = [];
    for (const item of incoming.map(record)) {
      const key = JSON.stringify(item);
      if (!seen.has(key)) additions.push(item);
      seen.add(key);
    }
    if (current.length + additions.length > limit) {
      throw new Error('Import would exceed 250 records. No entries were added.');
    }
    return [...additions, ...current];
  }

  function compare(a, b) {
    if (a.title.trim().toLowerCase() !== b.title.trim().toLowerCase()) {
      throw new Error('Choose two records of the same game.');
    }
    return Object.keys(stages).map(key => {
      const left = a.results[key];
      const right = b.results[key];
      const tested = val => val === 'pass' || val === 'blocked';
      let kind = 'same';
      if (left !== right) kind = tested(left) && tested(right) ? 'changed' : 'coverage';
      return {key, left, right, kind};
    });
  }

  async function fingerprint(file) {
    if (!file.size || file.size > maxFile) throw new Error('Choose a non-empty file up to 128 MiB.');
    if (!globalThis.crypto?.subtle) {
      throw new Error('File hashing is unavailable in this browser. You can still save without it.');
    }
    const digest = await globalThis.crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    const sha256 = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    return {sha256, bytes: file.size};
  }

  // Put user-supplied strings in indented code blocks, including every note line.
  function markdown(records, sample = false) {
    const block = value => String(value).split('\n').map(line => '    ' + line).join('\n');
    const lines = ['# Lanternlog', '', sample ? '**Fictional example.**' : 'Manual observations.',
      '', 'A blocked step describes one attempt. Its cause may be unknown.', ''];
    records.map(record).forEach((r, i) => {
      lines.push('## Record ' + (i + 1) + ' · ' + r.date, '',
        block([r.title, 'Version: ' + (r.version || 'Unknown'), 'Device: ' + (r.device || 'Unknown'),
          setups[r.setup] + ' / ' + networks[r.network]].join('\n')), '',
        '| Checkpoint | Observation |', '| --- | --- |');
      for (const [key, label] of Object.entries(stages)) {
        lines.push('| ' + label + ' | ' + outcomes[r.results[key]] + ' |');
      }
      if (r.notes) lines.push('', '### Notes', '', block(r.notes));
      if (r.sha256) lines.push('', '### File identity', '', block('SHA-256: ' + r.sha256 + '\nBytes: ' + r.bytes));
      lines.push('');
    });
    if (records.length === 2) {
      const diff = compare(...records).filter(row => row.kind !== 'same');
      lines.push('## Differences', '', '| Checkpoint | Record 1 | Record 2 | Type |', '| --- | --- | --- | --- |');
      for (const row of diff) {
        lines.push('| ' + [stages[row.key], outcomes[row.left], outcomes[row.right],
          row.kind === 'coverage' ? 'Coverage only' : 'Outcome'].join(' | ') + ' |');
      }
      if (!diff.length) lines.push('', 'All checkpoint labels match.');
    }
    return lines.join('\n') + '\n';
  }

  return {stages, outcomes, setups, networks, record, serialize, parse, merge, compare,
    fingerprint, markdown, maxImport, limit};
})();

if (typeof module !== 'undefined') module.exports = Journal;
