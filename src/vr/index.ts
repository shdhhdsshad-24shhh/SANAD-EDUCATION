import type { VRConfig } from '@/vr/types';
import { ACCOUNTING_ENV } from '@/vr/experiences/accounting';
import { TOURISM_ENV } from '@/vr/experiences/tourism';
import { HR_ENV } from '@/vr/experiences/hr';
import { IT_ENV } from '@/vr/experiences/it';
import { OFFICE_ENV } from '@/vr/experiences/office';
import { WAREHOUSE_ENV } from '@/vr/experiences/warehouse';

/* The Marketing virtual store is the original SANAD experience; it keeps its own dedicated page (VRStorePage) and full engine. */

export const EXPERIENCES: VRConfig[] = [
  ACCOUNTING_ENV,
  TOURISM_ENV,
  HR_ENV,
  IT_ENV,
  OFFICE_ENV,
  WAREHOUSE_ENV,
];

export const EXPERIENCE_SLUGS = EXPERIENCES.map((e) => e.slug);
