export interface LayoutGrid {
  rows: number;
  cols: number;
}

/** Các lựa chọn layout cho picker. */
export const LAYOUT_PRESETS: LayoutGrid[] = [
  { rows: 1, cols: 1 },
  { rows: 1, cols: 2 },
  { rows: 2, cols: 1 },
  { rows: 2, cols: 2 },
  { rows: 1, cols: 3 },
  { rows: 2, cols: 3 },
  { rows: 3, cols: 3 },
];

export const cellCount = (g: LayoutGrid) => g.rows * g.cols;

export const sameLayout = (a: LayoutGrid, b: LayoutGrid) => a.rows === b.rows && a.cols === b.cols;

/**
 * Layout mặc định theo modality (có thể cho người dùng đổi trong cấu hình).
 * XQ/DX/US/nội soi: 1x1. CT/MR/PT: 2x2.
 */
export type ModalityGroup = 'xq' | 'ct' | 'other';

export function modalityGroup(modality: string): ModalityGroup {
  const m = (modality || '').toUpperCase();
  if (['CT', 'MR', 'MRI', 'PT', 'PET', 'NM'].includes(m)) return 'ct';
  if (['DX', 'CR', 'XA', 'RF', 'DR', 'US', 'ES', 'MG'].includes(m)) return 'xq';
  return 'other';
}

export interface DefaultLayoutConfig {
  xq: LayoutGrid;
  ct: LayoutGrid;
  other: LayoutGrid;
}

export const DEFAULT_LAYOUT_CONFIG: DefaultLayoutConfig = {
  xq: { rows: 1, cols: 1 },
  ct: { rows: 2, cols: 2 },
  other: { rows: 1, cols: 1 },
};

export function defaultLayoutFor(modality: string, cfg: DefaultLayoutConfig = DEFAULT_LAYOUT_CONFIG): LayoutGrid {
  return cfg[modalityGroup(modality)];
}
