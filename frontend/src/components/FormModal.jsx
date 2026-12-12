import { useMemo, useState } from 'react';
import Modal from './Modal';
import { validateField } from '../utils/validators';
import { todayISO } from '../utils/format';

/**
 * Schema-driven form dialog.
 * field: { name, label, type: text|number|date|tel|email|textarea|select, required, options, numeric (select value -> Number),
 *          min, max, integer, decimals, step, maxLength, maxToday, disabled, hint, span: 2, placeholder,
 *          visible?(values), validate?(value, values) }
 * onSubmit(payload) must return a promise and throw a normalized error on failure.
 * Empty optional values are sent as null; numbers as numbers.
 */
export default function FormModal({ title, fields, initial = {}, onSubmit, onClose, submitLabel = 'Save', size = '', notes, intro }) {
  const [values, setValues] = useState(() => {
    const v = {};
    fields.forEach((f) => (v[f.name] = initial[f.name] ?? f.default ?? ''));
    return v;
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const today = useMemo(todayISO, []);

  const visibleFields = fields.filter((f) => !f.visible || f.visible(values));
  const set = (name, val) => {
    setValues((v) => ({ ...v, [name]: val }));
    setErrors((e) => ({ ...e, [name]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    visibleFields.forEach((f) => {
      const m = validateField(f, values[f.name], values);
      if (m) errs[f.name] = m;
    });
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    const payload = {};
    visibleFields.forEach((f) => {
      let v = values[f.name];
      if (typeof v === 'string') v = v.trim();
      if (v === '' || v === null || v === undefined) payload[f.name] = null;
      else if (f.type === 'number' || f.numeric) payload[f.name] = Number(v);
      else payload[f.name] = v;
    });
    setBusy(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      if (err?.details && typeof err.details === 'object') {
        const fe = {};
        Object.entries(err.details).forEach(([k, m]) => (fe[k] = m));
        setErrors(fe);
      }
      setFormError(err?.message || 'Could not save.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      size={size}
      onClose={busy ? undefined : onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="form-modal" className="btn btn-primary" disabled={busy}>
            {busy && <span className="spinner" />} {submitLabel}
          </button>
        </>
      }
    >
      <form id="form-modal" onSubmit={submit} noValidate>
        {intro}
        {formError && <div className="form-error" role="alert">{formError}</div>}
        {notes}
        <div className="form-grid">
          {visibleFields.map((f) => {
            const id = `f-${f.name}`;
            const err = errors[f.name];
            const common = {
              id, name: f.name, value: values[f.name] ?? '', disabled: f.disabled || busy,
              'aria-invalid': !!err, className: `${f.type === 'select' ? 'select' : f.type === 'textarea' ? 'textarea' : 'input'} ${err ? 'invalid' : ''}`,
              onChange: (e) => set(f.name, e.target.value),
            };
            return (
              <div key={f.name} className={`field ${f.span === 2 ? 'span-2' : ''}`}>
                <label htmlFor={id}>{f.label}{f.required && <span className="req">*</span>}</label>
                {f.type === 'select' ? (
                  <select {...common}>
                    <option value="">{f.placeholder || 'Select…'}</option>
                    {(typeof f.options === 'function' ? f.options(values) : f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === 'textarea' ? (
                  <textarea {...common} maxLength={f.maxLength} placeholder={f.placeholder} />
                ) : (
                  <input
                    {...common}
                    type={f.type === 'tel' ? 'tel' : f.type || 'text'}
                    step={f.type === 'number' ? (f.step ?? (f.decimals ? 1 / 10 ** f.decimals : 1)) : undefined}
                    min={f.type === 'number' ? f.min : f.type === 'date' ? f.minDate : undefined}
                    max={f.type === 'date' && f.maxToday ? today : f.type === 'number' ? f.max : undefined}
                    maxLength={f.maxLength}
                    placeholder={f.placeholder}
                    inputMode={f.type === 'number' ? 'decimal' : undefined}
                  />
                )}
                {err ? <span className="err">{err}</span> : (() => {
                  const h = typeof f.hint === 'function' ? f.hint(values) : f.hint;
                  return h ? <span className="hint">{h}</span> : null;
                })()}
              </div>
            );
          })}
        </div>
      </form>
    </Modal>
  );
}
