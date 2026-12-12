import { TONES } from '../utils/constants';
import { titleCase } from '../utils/format';

export default function Badge({ value, tone, children }) {
  const t = tone || TONES[value] || 'gray';
  return <span className={`badge ${t}`}>{children ?? titleCase(value)}</span>;
}
