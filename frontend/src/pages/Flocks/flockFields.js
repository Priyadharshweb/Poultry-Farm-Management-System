import { BIRD_TYPES, FLOCK_STATUS } from '../../utils/constants';
import { fmtNum } from '../../utils/format';

/** shedOpts: [{value,label,shedType,capacity}] · breedOpts: [{value,label,birdType}] */
export const flockFields = (shedOpts, breedOpts, mode, row) => {
  const locked = mode === 'edit' && row && row.currentCount !== row.initialCount;
  return [
    { name: 'flockCode', label: 'Flock code', required: true, maxLength: 30, placeholder: 'e.g. FL-2026-031', hint: 'Unique. Saved in upper case.' },
    { name: 'flockName', label: 'Flock name', required: true, maxLength: 100 },
    { name: 'birdType', label: 'Bird type', type: 'select', options: BIRD_TYPES, required: true, hint: 'Must match both the shed type and the breed type.' },
    {
      name: 'shedId', label: 'Shed', type: 'select', numeric: true, required: true,
      options: (v) => shedOpts.filter((s) => !v.birdType || s.shedType === v.birdType).map((s) => ({ value: s.value, label: s.label })),
    },
    {
      name: 'breedId', label: 'Breed', type: 'select', numeric: true, required: true,
      options: (v) => breedOpts.filter((b) => !v.birdType || b.birdType === v.birdType).map((b) => ({ value: b.value, label: b.label })),
    },
    {
      name: 'initialCount', label: 'Initial bird count', type: 'number', integer: true, min: 1, max: 10000000, required: true, disabled: locked,
      hint: (v) => {
        if (locked) return 'Locked: birds have already been removed through mortality or sales.';
        const s = shedOpts.find((x) => String(x.value) === String(v.shedId));
        return s ? `Shed capacity: ${fmtNum(s.capacity)} birds` : '';
      },
    },
    { name: 'chickWeightKg', label: 'Chick weight (kg)', type: 'number', min: 0.001, max: 999.999, decimals: 3, hint: 'Optional. Defaults to 0.040 kg.' },
    { name: 'startDate', label: 'Start date', type: 'date', required: true, maxToday: true },
    { name: 'status', label: 'Status', type: 'select', options: FLOCK_STATUS, default: 'ACTIVE', required: true, hint: 'Each shed can hold only one ACTIVE flock.' },
    {
      name: 'endDate', label: 'End date', type: 'date', visible: (v) => v.status && v.status !== 'ACTIVE',
      hint: 'Optional. Defaults to today when a flock is closed.',
      validate: (val, v) => (v.startDate && val < v.startDate ? 'End date cannot be before the start date' : ''),
    },
  ];
};
