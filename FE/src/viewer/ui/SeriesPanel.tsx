import { useEffect, useRef, useSyncExternalStore } from 'react';
import { t, tf } from '../model/i18n';
import { utilities as csUtilities } from '@cornerstonejs/core';
import { patientKey, patientLabel, seriesLabel, type SeriesEntry, type StudyEntry } from '../model/hierarchy';
import { DRAG_SERIES_MIME } from './ViewportGrid';
import { subscribeProgress, getProgressSnapshot } from '../core/seriesLoader';

interface SeriesThumbnailProps {
  imageId: string;
}

/** Vẽ ảnh đại diện của series ra canvas nhỏ (dùng tiện ích render sẵn của Cornerstone). */
function SeriesThumbnail({ imageId }: SeriesThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || !imageId) return;
    csUtilities
      .loadImageToCanvas({ canvas, imageId })
      .catch(() => {
        if (!cancelled) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#1f1f1f';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [imageId]);

  return <canvas ref={canvasRef} className="pacs-series-thumb" width={170} height={120} />;
}

interface SeriesPanelProps {
  studies: StudyEntry[];
  activeSeriesUID: string | null;
  /** Hiện thanh tiến trình nạp theo series. */
  showProgress: boolean;
  /** Hiện số series ở thẻ bệnh nhân. */
  showCount: boolean;
  /** Hiện mô tả series dưới thumbnail. */
  showDesc: boolean;
  /** Che tên/ID bệnh nhân bằng *****. */
  maskPatient: boolean;
  /** Cuộn tới thẻ series này khi nonce đổi (sau khi thả thêm file). */
  scrollTo?: { uid: string; nonce: number } | null;
  onSelectSeries: (series: SeriesEntry) => void;
}

export function SeriesPanel({ studies, activeSeriesUID, showProgress, showCount, showDesc, maskPatient, scrollTo, onSelectSeries }: SeriesPanelProps) {
  const scrollNonce = scrollTo?.nonce;
  const scrollUid = scrollTo?.uid;
  useEffect(() => {
    if (!scrollUid) return;
    const el = document.querySelector(`[data-series-uid="${CSS.escape(scrollUid)}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'start' });
  }, [scrollNonce, scrollUid]);

  const allProgress = useSyncExternalStore(subscribeProgress, getProgressSnapshot);
  const progress = showProgress ? allProgress : undefined;
  if (studies.length === 0) {
    return null; // chưa có ảnh -> ẩn khung thumbnail
  }

  // Gom theo bệnh nhân (studies đã sắp cạnh nhau) -> header ngăn cách giữa các bệnh nhân.
  const groups: { key: string; label: string; series: SeriesEntry[] }[] = [];
  for (const study of studies) {
    const key = patientKey(study);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, label: maskPatient ? '*****' : patientLabel(study), series: [] };
      groups.push(group);
    }
    group.series.push(...study.series);
  }

  return (
    <div className="pacs-series-panel">
      {groups.map((group) => (
        <div key={group.key} className="pacs-patient-group">
          <div className="pacs-patient-header" title={group.label}>
            <div className="name">{group.label}</div>
            {showCount && <div className="count">{tf('{n} series', { n: group.series.length })}</div>}
          </div>
          {group.series.map((series) => (
            <div
              key={series.seriesInstanceUID}
              className={`pacs-series-card${activeSeriesUID === series.seriesInstanceUID ? ' active' : ''}`}
              draggable
              data-series-uid={series.seriesInstanceUID}
              title={t('Bấm để xem ở ô đang chọn, hoặc kéo-thả vào 1 ô')}
              onClick={() => onSelectSeries(series)}
              onDragStart={(e) => {
                e.dataTransfer.setData(DRAG_SERIES_MIME, series.seriesInstanceUID);
                e.dataTransfer.effectAllowed = 'copy';
              }}
            >
              <div className="pacs-series-thumbbox">
                <SeriesThumbnail imageId={series.thumbnailImageId} />
                {(() => {
                  const p = progress?.[series.seriesInstanceUID];
                  if (!p || p.done >= p.total) return null;
                  return (
                    <div className="pacs-series-progress" title={tf('Đang nạp {d}/{t} ảnh', { d: p.done, t: p.total })}>
                      <div className="bar" style={{ width: `${(p.done / p.total) * 100}%` }} />
                    </div>
                  );
                })()}
              </div>
              <div className="pacs-series-meta">
                <span className="mod">{series.modality || '??'}</span>
                {(() => {
                  const p = progress?.[series.seriesInstanceUID];
                  return p && p.done < p.total ? tf('{d}/{t} ảnh', { d: p.done, t: p.total }) : tf('{n} ảnh', { n: series.imageIds.length });
                })()}
                {showDesc && <div style={{ color: '#8c8c8c', marginTop: 2 }}>{seriesLabel(series)}</div>}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
