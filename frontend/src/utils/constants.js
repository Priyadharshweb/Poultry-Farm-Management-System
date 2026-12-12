export const BIRD_TYPES = [
  { value: 'LAYER', label: 'Layer' },
  { value: 'BROILER', label: 'Broiler' },
];
export const ACTIVE_STATUS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
];
export const SHED_STATUS = [...ACTIVE_STATUS, { value: 'MAINTENANCE', label: 'Maintenance' }];
export const FLOCK_STATUS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CULLED', label: 'Culled' },
];
export const FEED_STAGES = [
  { value: 'STARTER', label: 'Starter' },
  { value: 'GROWER', label: 'Grower' },
  { value: 'FINISHER', label: 'Finisher' },
  { value: 'PRE_LAYER', label: 'Pre-layer' },
  { value: 'LAYER', label: 'Layer' },
];
export const MORTALITY_REASONS = [
  { value: 'DISEASE', label: 'Disease' },
  { value: 'HEAT_STRESS', label: 'Heat stress' },
  { value: 'INJURY', label: 'Injury' },
  { value: 'CULLING', label: 'Culling' },
  { value: 'PREDATOR', label: 'Predator' },
  { value: 'UNKNOWN', label: 'Unknown' },
  { value: 'OTHER', label: 'Other' },
];
export const VACCINATION_STATUS = [
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'MISSED', label: 'Missed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];
export const PAYMENT_STATUS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'PARTIAL', label: 'Partial' },
  { value: 'PAID', label: 'Paid' },
];
/** Statuses the API accepts when creating/updating a PO (the rest are set by later procure-to-pay steps). */
export const PO_WRITABLE_STATUS = [
  { value: 'CREATED', label: 'Created' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'CANCELLED', label: 'Cancelled' },
];
export const PO_ALL_STATUS = [
  ...PO_WRITABLE_STATUS,
  { value: 'PARTIALLY_RECEIVED', label: 'Partially received' },
  { value: 'RECEIVED', label: 'Received' },
  { value: 'INVOICED', label: 'Invoiced' },
  { value: 'PAID', label: 'Paid' },
];
export const PO_EDITABLE = ['CREATED', 'APPROVED'];
export const PO_DELETABLE = ['CREATED', 'CANCELLED'];

export const VACCINATION_METHODS = [
  'INJECTION', 'EYE_DROP', 'DRINKING_WATER', 'SPRAY', 'WING_WEB', 'OTHER',
].map((v) => ({ value: v, label: v.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) }));

/** Badge tone per status value. */
export const TONES = {
  ACTIVE: 'green', COMPLETED: 'blue', CULLED: 'red', INACTIVE: 'gray', MAINTENANCE: 'amber',
  SCHEDULED: 'amber', MISSED: 'red', CANCELLED: 'gray',
  PENDING: 'amber', PARTIAL: 'blue', PAID: 'green',
  CREATED: 'gray', APPROVED: 'blue', PARTIALLY_RECEIVED: 'amber', RECEIVED: 'green', INVOICED: 'blue',
  LAYER: 'amber', BROILER: 'clay',
};

export const CHART_COLORS = ['#1f6f4a', '#e0a526', '#4fae7b', '#b8512f', '#2d6a8f', '#8a9a5b', '#6d4c9a', '#c7d9cd'];
