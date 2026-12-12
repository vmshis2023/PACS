import type { LayoutGrid } from '../model/layout';
import { t, tf } from '../model/i18n';
import { cellCount } from '../model/layout';
import { useSyncExternalStore } from 'react';
import type { StackInfo } from '../core/ViewerEngine';
import { getCellInfoStore, subscribeCellInfo } from '../core/infoStore';

/** Thông tin mô tả nội dung 1 ô (lấy từ series đã gán vào ô). */
export interface CellMeta {
  patientName?: string;
  modality?: string;
  description?: string;
}

export const DRAG_SERIES_MIME = 'application/x-pacs-series';

interface ViewportGridProps {
  /** Hiện chữ "Kéo series vào đây" ở ô trống (ẩn khi chưa nạp ảnh). */
  showDropHint: boolean;
  /** Hiện thông tin ở 4 góc ảnh. */
  showOverlay: boolean;
  grid: LayoutGrid;
  activeCell: number;
  maximizedCell: number | null;
  cellMeta: Record<number, CellMeta>;
  cellInfo: Record<number, StackInfo>;
  registerCell: (index: number, el: HTMLDivElement | null) => void;
  onActivate: (index: number) => void;
  onToggleMaximize: (index: number) => void;
  onDropSeries: (index: number, seriesUID: string) => void;
}

export function ViewportGrid(props: ViewportGridProps) {
  const { grid, activeCell, maximizedCell, cellMeta, cellInfo, registerCell, onActivate, onToggleMaximize, onDropSeries } =
    props;

  const total = cellCount(grid);
  const maximized = maximizedCell != null;

  return (
    <div
      className={`pacs-grid${maximized ? ' maximized' : ''}`}
      style={{
        gridTemplateColumns: `repeat(${grid.cols}, 1fr)`,
        gridTemplateRows: `repeat(${grid.rows}, 1fr)`,
      }}
    >
      {Array.from({ length: total }, (_, idx) => {
        const meta = cellMeta[idx];
        const info = cellInfo[idx];
        const hasImage = !!info && info.total > 0;
        const isMax = maximizedCell === idx;
        const hidden = maximized && !isMax;

        return (
          <div
            key={idx}
            data-cell={idx}
            className={`pacs-cell${activeCell === idx ? ' active' : ''}${isMax ? ' is-max' : ''}${hidden ? ' hidden' : ''}`}
            onPointerDown={() => onActivate(idx)}
            onDoubleClick={() => onToggleMaximize(idx)}
            onContextMenu={(e) => e.preventDefault()}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes(DRAG_SERIES_MIME)) {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
              }
            }}
            onDrop={(e) => {
              const uid = e.dataTransfer.getData(DRAG_SERIES_MIME);
              if (uid) {
                e.preventDefault();
                onActivate(idx);
                onDropSeries(idx, uid);
              }
            }}
          >
            <div ref={(el) => registerCell(idx, el)} className="pacs-cell-canvas cs-viewport-element" />

            {!hasImage && props.showDropHint && <div className="pacs-cell-empty">{t('Kéo series vào đây')}</div>}

            {props.showOverlay && (meta?.patientName || hasImage) && (
              <div className="pacs-cell-overlay tl">
                {meta?.patientName && <div>{meta.patientName}</div>}
                {meta?.modality && (
                  <div>
                    <span className="mod">{meta.modality}</span>
                    {meta.description}
                  </div>
                )}
              </div>
            )}

            {props.showOverlay && hasImage && <SliceOverlay idx={idx} />}
          </div>
        );
      })}
    </div>
  );
}

/** Góc dưới-phải: tự cập nhật theo store, không làm render lại cả trang. */
function SliceOverlay({ idx }: { idx: number }) {
  const info = useSyncExternalStore(
    (cb) => subscribeCellInfo(idx, cb),
    () => getCellInfoStore(idx),
  );
  if (!info) return null;
  return (
    <div className="pacs-cell-overlay br">
      <div>{tf('Lát {i}/{n}', { i: info.index + 1, n: info.total })}</div>
      {info.windowWidth > 0 && (
        <div>
          W {Math.round(info.windowWidth)} / L {Math.round(info.windowCenter)}
        </div>
      )}
    </div>
  );
}
