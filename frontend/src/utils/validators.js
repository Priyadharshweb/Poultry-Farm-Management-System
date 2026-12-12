const PHONE = /^[0-9+\- ]{7,20}$/;
export const phoneMessage = 'Use 7–20 digits, spaces, + or -';

/** Mirrors the Bean Validation rules on the backend request DTOs. Returns an error string or ''. */
export function validateField(f, raw, values) {
  const v = typeof raw === 'string' ? raw.trim() : raw;
  const empty = v === '' || v === null || v === undefined;
  if (f.required && empty) return `${f.label} is required`;
  if (empty) return '';
  if (f.type === 'number') {
    const n = Number(v);
    if (Number.isNaN(n)) return `${f.label} must be a number`;
    if (f.integer && !Number.isInteger(n)) return `${f.label} must be a whole number`;
    if (f.min !== undefined && n < f.min) return `${f.label} must be at least ${f.min}`;
    if (f.max !== undefined && n > f.max) return `${f.label} must be at most ${f.max}`;
    if (f.decimals !== undefined) {
      const frac = String(v).split('.')[1];
      if (frac && frac.length > f.decimals) return `${f.label} allows at most ${f.decimals} decimal places`;
    }
  }
  if (f.maxLength && String(v).length > f.maxLength) return `${f.label} must be ${f.maxLength} characters or fewer`;
  if (f.type === 'tel' && !PHONE.test(String(v))) return phoneMessage;
  if (f.type === 'date' && f.maxToday) {
    const t = new Date();
    const today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    if (v > today) return `${f.label} cannot be in the future`;
  }
  if (f.validate) return f.validate(v, values) || '';
  return '';
}
