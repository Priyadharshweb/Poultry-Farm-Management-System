import { BIRD_TYPES, SHED_STATUS } from '../../utils/constants';

export const shedFields = (farmOptions) => [
  { name: 'farmId', label: 'Farm', type: 'select', numeric: true, required: true, options: farmOptions },
  { name: 'shedCode', label: 'Shed code', required: true, maxLength: 20, placeholder: 'e.g. S31', hint: 'Unique within the farm.' },
  { name: 'shedName', label: 'Shed name', required: true, maxLength: 100 },
  { name: 'shedType', label: 'Shed type', type: 'select', options: BIRD_TYPES, required: true },
  { name: 'capacity', label: 'Bird capacity', type: 'number', integer: true, min: 1, max: 99999999, required: true },
  { name: 'areaSqft', label: 'Area (sq ft)', type: 'number', min: 0, decimals: 2 },
  { name: 'status', label: 'Status', type: 'select', options: SHED_STATUS, default: 'ACTIVE', required: true },
];

export const shedEditNote = 'While an ACTIVE flock lives in this shed, the capacity cannot go below its current bird count and the shed type cannot be changed.';
