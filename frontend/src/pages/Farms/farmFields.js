import { ACTIVE_STATUS } from '../../utils/constants';

export const farmFields = [
  { name: 'farmCode', label: 'Farm code', required: true, maxLength: 20, placeholder: 'e.g. F04', hint: 'Unique. Saved in upper case.' },
  { name: 'farmName', label: 'Farm name', required: true, maxLength: 100 },
  { name: 'location', label: 'Location / address', maxLength: 200, span: 2 },
  { name: 'district', label: 'District', maxLength: 60 },
  { name: 'state', label: 'State', maxLength: 60 },
  { name: 'contactPerson', label: 'Contact person', maxLength: 100 },
  { name: 'contactPhone', label: 'Contact phone', type: 'tel' },
  { name: 'status', label: 'Status', type: 'select', options: ACTIVE_STATUS, default: 'ACTIVE', required: true },
];
