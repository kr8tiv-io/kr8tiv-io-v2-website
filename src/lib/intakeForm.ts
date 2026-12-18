/**
 * KR8TIV intake-form client logic.
 *
 * Responsibilities:
 *   • Choice / tier button state toggling (radio + multi-select)
 *   • LocalStorage autosave so progress survives refresh
 *   • Drag-and-drop file list
 *   • Submit: serialize to text summary, prefill mailto, copy-to-clipboard
 *
 * Delivery: FormSubmit AJAX via ./intakeDelivery (no inbox address in markup).
 * Attachments are listed in the email; the user sends the files separately.
 */

import { sendIntake, EMAIL_RE, MIN_FILL_MS } from './intakeDelivery';

const STORAGE_KEY = 'kr8tiv-intake-v1';

interface Attachment { name: string; size: number; type: string; }

interface FormState {
  fields: Record<string, string | string[] | number>;
  attachments: Attachment[];
}

function loadState(): FormState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as FormState;
  } catch {}
  return { fields: {}, attachments: [] };
}
function saveState(s: FormState): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
}

export function initIntake(): void {
  const rootMaybe = document.querySelector<HTMLFormElement>('#intake-form');
  if (!rootMaybe) return;
  // Hoist a non-nullable alias so hoisted `function` declarations below
  // (updateProgress, autosave, serialize) can close over a narrowed type
  // without TS losing the narrowing across the hoist boundary.
  const root: HTMLFormElement = rootMaybe;

  const state = loadState();

  // Pre-populate disciplines and budget tier when arriving from the
  // ScopeEstimator (/start/?scope=web,brand&tier=2k_10k).
  try {
    const params = new URLSearchParams(window.location.search);
    const scopeParam = params.get('scope');
    const tierParam = params.get('tier');
    if (scopeParam) {
      const scopes = scopeParam.split(',').map((s) => s.trim()).filter(Boolean);
      if (scopes.length) state.fields['project_type'] = scopes;
    }
    if (tierParam) {
      state.fields['budget_tier'] = tierParam.trim();
    }
  } catch {}

  // Restore draft selections and let native labels and inputs handle activation.
  const choices = root.querySelectorAll<HTMLLabelElement>('.choice');
  choices.forEach((choice) => {
    const input = choice.querySelector('input');
    if (!input) return;
    const saved = state.fields[input.name];
    input.checked = Array.isArray(saved) ? saved.includes(input.value) : saved === input.value;
    choice.classList.toggle('checked', input.checked);
  });
  root.querySelectorAll<HTMLInputElement>('.intake-consent input').forEach((input) => {
    input.checked = state.fields[input.name] === input.value;
  });
  root.addEventListener('change', () => {
    choices.forEach((choice) => choice.classList.toggle('checked', choice.querySelector('input')?.checked === true));
  });

  // ============ Plain inputs / textareas / selects ============
  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    'input:not([type="file"]):not([type="checkbox"]):not([type="radio"]), textarea, select'
  ).forEach((el) => {
    const name = el.name;
    if (!name) return;
    const saved = state.fields[name];
    if (saved !== undefined && typeof saved !== 'object') { el.value = String(saved); }
  });

  // ============ Range sliders — update numeric label ============
  root.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach((el) => {
    const valueLabel = el.parentElement?.querySelector<HTMLElement>('.tone-value');
    const update = () => {
      if (valueLabel) valueLabel.textContent = el.value;
    };
    el.addEventListener('input', update);
    update();
  });

  // ============ File drop zone ============
  const drop = root.querySelector<HTMLElement>('.file-drop');
  const fileInput = root.querySelector<HTMLInputElement>('#attachments');
  const fileList = root.querySelector<HTMLElement>('#file-list');
  const attachments: Attachment[] = [...(state.attachments || [])];

  function renderFileList(): void {
    if (!fileList) return;
    fileList.innerHTML = '';
    attachments.forEach((f, i) => {
      const item = document.createElement('div');
      item.className = 'file-item';
      item.innerHTML = `
        <span class="fname">${escapeHtml(f.name)}</span>
        <span class="fsize">${(f.size / 1024).toFixed(0)} KB</span>
        <button type="button" class="fremove" aria-label="Remove">×</button>
      `;
      item.querySelector('.fremove')?.addEventListener('click', () => {
        attachments.splice(i, 1);
        renderFileList();
        autosave();
      });
      fileList.appendChild(item);
    });
  }
  renderFileList();

  const addFiles = (files: FileList | null): void => {
    if (!files) return;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f) continue;
      attachments.push({ name: f.name, size: f.size, type: f.type });
    }
    renderFileList();
    autosave();
  };
  fileInput?.addEventListener('change', (e) => {
    addFiles((e.target as HTMLInputElement).files);
  });
  if (drop) {
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e: Event) => {
      e.preventDefault();
      drop.classList.add('drag-over');
    }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e: Event) => {
      e.preventDefault();
      drop.classList.remove('drag-over');
    }));
    drop.addEventListener('drop', (e: DragEvent) => {
      addFiles(e.dataTransfer?.files ?? null);
    });
  }

  const details = root.querySelector<HTMLDetailsElement>('#intake-more');
  const detailNames = new Set(Array.from(details?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('[name]') ?? [], (field) => field.name));
  const defaultRanges = new Map(Array.from(details?.querySelectorAll<HTMLInputElement>('input[type="range"]') ?? [], (field) => [field.name, field.defaultValue]));
  if (details) {
    details.open = attachments.length > 0 || [...detailNames].some((key) => {
      const saved = state.fields[key];
      return Boolean(saved && saved !== defaultRanges.get(key));
    });
  }

  function autosave(): void {
    if (delivered) return;
    state.fields = serialize();
    state.attachments = attachments;
    saveState(state);
  }

  let delivered = false;
  let submitting = false;
  root.addEventListener('input', autosave);
  root.addEventListener('change', autosave);

  // ============ Serialize to object ============
  function serialize(includeDetails = true): Record<string, string | string[]> {
    const fd = new FormData(root);
    const out: Record<string, string | string[]> = {};
    for (const [key, raw] of fd.entries()) {
      if (!includeDetails && detailNames.has(key)) continue;
      const val = String(raw);
      if (out[key] === undefined) out[key] = val;
      else if (Array.isArray(out[key])) (out[key] as string[]).push(val);
      else out[key] = [out[key] as string, val];
    }
    return out;
  }

  // ============ Validation ============
  const startedAt = Date.now();
  const errorBox = document.querySelector<HTMLElement>('#intake-errors');
  const statusEl = document.querySelector<HTMLElement>('#intake-status');
  const submitBtn = root.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = false;

  const labelFor = (el: HTMLElement): string => {
    const field = el.closest('.field, .consent');
    const lab = field?.querySelector('label:not(.choice):not(.tier), h4');
    return (lab?.textContent || (el as HTMLInputElement).name || 'This field').replace(/[✦*]/g, '').trim();
  };
  const clearErrors = (): void => {
    root.querySelectorAll('.field-error').forEach((n) => n.remove());
    root.querySelectorAll('[aria-invalid="true"]').forEach((n) => n.removeAttribute('aria-invalid'));
    root.querySelectorAll('.is-invalid').forEach((n) => n.classList.remove('is-invalid'));
    if (errorBox) { errorBox.hidden = true; errorBox.innerHTML = ''; }
  };
  const flag = (el: HTMLElement, msg: string, groupEl?: HTMLElement | null): void => {
    const anchor = groupEl || el;
    if (groupEl) groupEl.classList.add('is-invalid'); else el.setAttribute('aria-invalid', 'true');
    const m = document.createElement('span');
    m.className = 'field-error';
    m.id = `err-${(el as HTMLInputElement).name || el.id}`;
    m.textContent = msg;
    anchor.insertAdjacentElement('afterend', m);
    if (!groupEl) el.setAttribute('aria-describedby', m.id);
  };

  function validate(): { el: HTMLElement; msg: string }[] {
    clearErrors();
    const errs: { el: HTMLElement; msg: string }[] = [];
    const seenGroups = new Set<string>();
    const groupCheck = (el: HTMLInputElement, msg: string) => {
      if (seenGroups.has(el.name)) return;
      seenGroups.add(el.name);
      if (!root.querySelector(`[name="${CSS.escape(el.name)}"]:checked`)) {
        const grid = el.closest<HTMLElement>('.choice-grid, .tier-grid');
        flag(el, msg, grid); errs.push({ el: grid || el, msg });
      }
    };
    root.querySelectorAll<HTMLInputElement>('[data-required-group]').forEach((el) =>
      groupCheck(el, 'Pick at least one.'));
    root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[required]').forEach((el) => {
      if (el.type === 'radio' || el.type === 'checkbox') { groupCheck(el as HTMLInputElement, 'Please agree to be contacted about this project.'); return; }
      const v = (el.value || '').trim();
      if (!v) { const msg = `${labelFor(el)} is required.`; flag(el, msg); errs.push({ el, msg }); return; }
      if (el.type === 'email' && !EMAIL_RE.test(v)) { const msg = 'Enter a valid email address.'; flag(el, msg); errs.push({ el, msg }); }
    });
    if (errs.length && errorBox) {
      errorBox.hidden = false;
      errorBox.innerHTML = `<strong>${errs.length} thing${errs.length > 1 ? 's' : ''} to fix before sending:</strong><ul></ul>`;
      const ul = errorBox.querySelector('ul')!;
      errs.forEach(({ el, msg }) => {
        const li = document.createElement('li'); const a = document.createElement('a');
        a.href = '#'; a.textContent = msg;
        a.addEventListener('click', (ev) => { ev.preventDefault(); el.scrollIntoView({ block: 'center' }); (el.querySelector?.('input') as HTMLElement | null ?? el).focus?.(); });
        li.appendChild(a); ul.appendChild(li);
      });
    }
    return errs;
  }

  // ============ Submit ============
  // Delivery goes through FormSubmit's AJAX route (see intakeDelivery.ts).
  // A lead event is recorded after FormSubmit accepts the inquiry.
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting || delivered) return;
    const errs = validate();
    if (errs.length) {
      errorBox?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const first = errs[0]!.el;
      (first.matches('input,textarea,select') ? first : first.querySelector<HTMLElement>('input'))?.focus({ preventScroll: true });
      if (statusEl) { statusEl.textContent = 'Not sent yet. Fix the highlighted fields.'; statusEl.classList.add('is-error'); }
      return;
    }
    const data = serialize(details?.open === true);
    const includedAttachments = details?.open ? attachments : [];
    // Spam guards: honeypot filled, or submitted faster than a human could.
    const honey = String(data['_honey'] ?? '').trim();
    if (honey || Date.now() - startedAt < MIN_FILL_MS) {
      if (statusEl) { statusEl.textContent = 'Hmm, that was fast. Give it a second and try again.'; statusEl.classList.add('is-error'); }
      return;
    }
    const summary = buildSummary(data, includedAttachments);
    const flat: Record<string, string> = {};
    for (const [k, v] of Object.entries(data)) {
      if (k.startsWith('_') || k === 'attachments' || !v) continue;
      flat[k] = Array.isArray(v) ? v.join(', ') : v;
    }
    if (includedAttachments.length) flat['attachments_to_follow'] = includedAttachments.map((f) => f.name).join(', ');
    flat['summary'] = summary;

    submitting = true;
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending…'; }
    if (statusEl) { statusEl.textContent = 'Sending…'; statusEl.classList.remove('is-error'); }

    const sendingNotice = window.setTimeout(() => {
      if (statusEl) statusEl.textContent = 'Still sending. Keep this page open while the mail service responds.';
    }, 8000);
    const res = await sendIntake(flat, {
      subject: `KR8TIV intake · ${data['name'] ?? 'unknown'} · ${data['company'] ?? ''}`.trim(),
      replyTo: String(data['email'] ?? ''),
      site: 'kr8tiv.io/start',
    });

    window.clearTimeout(sendingNotice);
    submitting = false;
    const summaryEl = document.querySelector<HTMLElement>('#intake-summary');
    const pre = document.querySelector<HTMLElement>('#intake-summary-text');
    const openBtn = document.querySelector<HTMLButtonElement>('#intake-mail-open');
    const copyBtn = document.querySelector<HTMLButtonElement>('#intake-copy');
    const title = document.querySelector<HTMLElement>('#intake-summary-title');
    const lead = document.querySelector<HTMLElement>('#intake-summary-lead');
    if (pre) pre.textContent = summary;
    if (copyBtn) copyBtn.onclick = async () => {
      try { await navigator.clipboard.writeText(summary); copyBtn.textContent = '✓ Copied'; } catch {}
      setTimeout(() => { copyBtn.textContent = 'Copy summary'; }, 2000);
    };

    if (res.ok) {
      delivered = true;
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
      const track = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
      track?.('event', 'generate_lead', { method: 'intake_submit' });
      if (title) title.textContent = 'Intake sent.';
      if (lead) lead.textContent = 'Matt has your brief and replies within 24h on weekdays. A copy of what you sent is below.';
      if (openBtn) openBtn.hidden = true;
      if (submitBtn) submitBtn.textContent = '✓ Sent';
      if (statusEl) statusEl.textContent = 'Sent. Matt replies within 24h on weekdays.';
    } else {
      console.error('[intake] delivery failed:', res.reason);
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Try again ↳'; }
      if (statusEl) { statusEl.textContent = "Delivery couldn’t be confirmed. Your answers are saved, and you can email them below."; statusEl.classList.add('is-error'); }
      if (title) title.textContent = 'Not sent yet.';
      if (lead) lead.textContent = 'The mail service didn’t confirm delivery. Your answers are saved in this browser. You can email them to Matt or copy the summary.';
      if (openBtn) {
        openBtn.hidden = false; openBtn.textContent = 'Email it to Matt ↳';
        const subject = encodeURIComponent(`KR8TIV intake · ${data['name'] ?? ''} · ${data['company'] ?? ''}`);
        openBtn.onclick = () => { window.location.href = `mailto:lucidbloks@gmail.com?subject=${subject}&body=${encodeURIComponent(summary)}`; };
      }
    }
    if (summaryEl) { summaryEl.classList.add('show'); summaryEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });

  // Clear a field's error as soon as the user fixes it.
  root.addEventListener('input', (ev) => {
    const t = ev.target as HTMLElement;
    if (t.getAttribute('aria-invalid') === 'true') { t.removeAttribute('aria-invalid'); document.getElementById(`err-${(t as HTMLInputElement).name}`)?.remove(); }
  });
  root.addEventListener('click', (ev) => {
    const grid = (ev.target as HTMLElement).closest('.choice-grid.is-invalid, .tier-grid.is-invalid');
    if (grid) { grid.classList.remove('is-invalid'); grid.nextElementSibling?.classList.contains('field-error') && grid.nextElementSibling.remove(); }
  });

  function buildSummary(data: Record<string, string | string[]>, files: Attachment[]): string {
    const sectionOrder = [
      ['HELLO', ['name', 'email', 'company', 'role', 'phone', 'where', 'referral_source']],
      ['PROJECT BASICS', ['project_type', 'project_stage', 'project_desc']],
      ['TIMELINE', ['start_date', 'launch_date', 'urgency']],
      ['BUDGET', ['budget_tier', 'payment_pref']],
      ['GOALS', ['goals', 'kpi']],
      ['AUDIENCE', ['audience_desc', 'age_range', 'geography', 'psychographics']],
      ['COMPETITORS', ['competitor_1', 'competitor_1_note', 'competitor_2', 'competitor_2_note', 'competitor_3', 'competitor_3_note']],
      ['TECH', ['current_site', 'cms_pref', 'integrations']],
      ['DESIGN', ['tone_luxury', 'tone_volume', 'tone_era', 'references', 'avoid']],
      ['CONSENT', ['privacy_consent']]
    ] as const;
    let out = 'KR8TIV INTAKE FORM\n' + '='.repeat(50) + '\n\n';
    sectionOrder.forEach(([title, keys]) => {
      const included = keys.filter((k) => data[k]);
      if (!included.length) return;
      out += '─── ' + title + ' ───\n';
      included.forEach((k) => {
        const v = data[k];
        if (v === undefined || v === '') return;
        const display = Array.isArray(v) ? v.join(', ') : v;
        out += `  ${k.toUpperCase().replace(/_/g, ' ')}: ${display}\n`;
      });
      out += '\n';
    });
    if (files.length) {
      out += '─── ATTACHMENTS ───\n';
      files.forEach((f) => {
        out += `  · ${f.name} (${(f.size / 1024).toFixed(0)} KB)\n`;
      });
      out += '\n  → Please email these files to lucidbloks@gmail.com with the subject above.\n';
    }
    return out;
  }

  function escapeHtml(s: string): string {
    return s.replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
  }
}
