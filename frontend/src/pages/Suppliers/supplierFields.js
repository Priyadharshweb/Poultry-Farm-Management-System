import { ACTIVE_STATUS } from '../../utils/constants';

export const supplierFields = [
  { name: 'supplierCode', label: 'Supplier code', required: true, maxLength: 20, placeholder: 'e.g. SUP-05', hint: 'Unique. Saved in upper case.' },
  { name: 'supplierName', label: 'Supplier name', required: true, maxLength: 120 },
  { name: 'contactPerson', label: 'Contact person', maxLength: 100 },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'email', label: 'Email', type: 'email', maxLength: 120 },
  { name: 'gstNumber', label: 'GST number', maxLength: 20 },
  { name: 'address', label: 'Address', maxLength: 250, span: 2 },
  { name: 'status', label: 'Status', type: 'select', options: ACTIVE_STATUS, default: 'ACTIVE', required: true },
];
