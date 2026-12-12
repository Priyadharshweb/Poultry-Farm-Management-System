import { BIRD_TYPES, ACTIVE_STATUS, FEED_STAGES } from '../../utils/constants';
import { todayISO, fmtINR } from '../../utils/format';

export const feedTypeFields = [
  { name: 'feedCode', label: 'Feed code', required: true, maxLength: 20, placeholder: 'e.g. LYR-XTR', hint: 'Unique. Saved in upper case.' },
  { name: 'feedName', label: 'Feed name', required: true, maxLength: 100 },
  { name: 'birdType', label: 'Bird type', type: 'select', options: BIRD_TYPES, required: true },
  { name: 'stage', label: 'Stage', type: 'select', options: FEED_STAGES, required: true },
  { name: 'proteinPct', label: 'Protein (%)', type: 'number', min: 0, max: 100, decimals: 1 },
  { name: 'defaultCostPerKg', label: 'Default cost per kg (₹)', type: 'number', min: 0, decimals: 2, max: 99999999.99, required: true },
  { name: 'status', label: 'Status', type: 'select', options: ACTIVE_STATUS, default: 'ACTIVE', required: true },
];

/** flocks: raw flock list · feedTypes: raw feed type list */
export const feedIssueFields = (flocks, feedTypes, mode) => {
  const flockById = Object.fromEntries(flocks.map((f) => [String(f.id), f]));
  return [
    {
      name: 'flockId', label: 'Flock', type: 'select', numeric: true, required: true, disabled: mode === 'edit', span: 2,
      options: flocks.filter((f) => mode === 'edit' || f.status === 'ACTIVE').map((f) => ({ value: f.id, label: `${f.flockCode} · ${f.farmName} / ${f.shedName} (${f.birdType})` })),
      hint: mode === 'edit' ? 'The flock of an issue cannot be changed. Delete and re-create it instead.' : 'Only ACTIVE flocks can receive feed.',
    },
    {
      name: 'feedTypeId', label: 'Feed type', type: 'select', numeric: true, required: true,
      options: (v) => {
        const bt = flockById[String(v.flockId)]?.birdType;
        return feedTypes.filter((t) => t.status === 'ACTIVE' && (!bt || t.birdType === bt)).map((t) => ({ value: t.id, label: `${t.feedName} (${t.stage.toLowerCase().replace('_', '-')})` }));
      },
      hint: (v) => (flockById[String(v.flockId)] ? `Showing ${flockById[String(v.flockId)].birdType.toLowerCase()} feeds only` : 'Select a flock first'),
    },
    { name: 'issueDate', label: 'Issue date', type: 'date', required: true, maxToday: true, default: todayISO() },
    { name: 'quantityKg', label: 'Quantity (kg)', type: 'number', min: 0.01, max: 99999999.99, decimals: 2, required: true },
    {
      name: 'costPerKg', label: 'Cost per kg (₹)', type: 'number', min: 0, decimals: 2, max: 99999999.99,
      hint: (v) => {
        const t = feedTypes.find((x) => String(x.id) === String(v.feedTypeId));
        return t ? `Leave empty to use the default ${fmtINR(t.defaultCostPerKg)} per kg` : 'Optional. Defaults to the feed type cost.';
      },
    },
    { name: 'remarks', label: 'Remarks', maxLength: 250, span: 2 },
  ];
};
