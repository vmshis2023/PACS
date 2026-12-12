import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t, tf, setLanguage } from '../model/i18n';
import { Modal, Spin, message } from 'antd';
import { Enums as CsEnums, eventTarget } from '@cornerstonejs/core';
const CsEvents = CsEnums.Events;
import { initCornerstone } from '../core/cornerstone';
import { ViewerEngine, type StackInfo } from '../core/ViewerEngine';
import { parseDicomFiles, getDicomFileForImageId, type ParsedInstance } from '../data/dicomFileParser';
import { filesFromDrop } from '../data/dropFiles';
import { isPlainImage, imagesToDicomFiles } from '../data/imageToDicom';
import { buildHierarchy, patientLabel, seriesLabel, type SeriesEntry, type StudyEntry } from '../model/hierarchy';
import { cellCount, defaultLayoutFor, type LayoutGrid } from '../model/layout';
import { setCellInfoStore, getCellInfoStore, clearCellInfoStore } from '../core/infoStore';
import { prefetchSeries, resetSeriesLoader } from '../core/seriesLoader';
import { loadConfig, saveConfig, hasLocalConfig, mergeConfig, baseConfig, setSystemDefaults, onConfigSaved, anySync, SYNC_ALL, SYNC_NONE, type SyncOptions, type ViewerConfig } from '../model/config';
import {
  loadHotkeys,
  saveHotkeys,
  hasLocalHotkeys,
  onHotkeysSaved,
  DEFAULT_HOTKEYS,
  buildReverseMap,
  eventToHotkey,
  type HotkeyMap,
  type HotkeyAction,
} from '../model/hotkeys';
import type { MouseToolName, ToolbarTool } from '../tools/toolGroup';
import { Toolbar, type DownloadKind } from './Toolbar';
import { saveBlob, safeName, zipFiles, printImage } from '../data/exporter';
import { SeriesPanel } from './SeriesPanel';
import { ViewportGrid, type CellMeta } from './ViewportGrid';
import { DicomTagModal } from './DicomTagModal';
import { PreferencesModal } from './PreferencesModal';
import { listenForOpenStudy, loadStudyFiles } from '../data/studyLoader';
import {
  fetchSettings,
  parseObject,
  queueUserSave,
  resetUserSettings,
  saveSystemSettings,
  setViewerToken,
  tokenIsAdmin,
} from '../data/settingsApi';
import './viewer.css';

const MASK = '*****';

export function DicomViewerPage() {
  const engineRef = useRef<ViewerEngine | null>(null);
  const cellEls = useRef<(HTMLDivElement | null)[]>([]);
  const loadedRef = useRef<Record<number, string>>({});
  const allInstancesRef = useRef<ParsedInstance[]>([]);
  const startIndexRef = useRef<Record<number, number>>({});
  const cellAssign_current = useRef<Record<number, string>>({});
  const handleActivateRef = useRef<(i: number) => void>(() => {});
  const rootRef = useRef<HTMLDivElement>(null);
  const gridWrapRef = useRef<HTMLDivElement>(null);

  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [studyLoadText, setStudyLoadText] = useState<string | null>(null); // thông báo tải ca chụp từ server, hiện giữa viewport
  const [studies, setStudies] = useState<StudyEntry[]>([]);

  const [layout, setLayoutState] = useState<LayoutGrid>(() => loadConfig().defaultLayout.xq);
  const [cellAssign, setCellAssign] = useState<Record<number, string>>({});
  const [activeCell, setActiveCell] = useState(0);
  const [maximizedCell, setMaximizedCell] = useState<number | null>(null);

  const [refLines, setRefLines] = useState(false);
  const [scrollTo, setScrollTo] = useState<{ uid: string; nonce: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const [showOverlay, setShowOverlay] = useState(true);
  const [maskPatient, setMaskPatient] = useState(false);
  const [activeTool, setActiveTool] = useState<ToolbarTool>('Pointer');
  const [config, setConfig] = useState<ViewerConfig>(() => loadConfig());
  const [isAdmin, setIsAdmin] = useState(false);
  const configRef = useRef(config);
  configRef.current = config;
  setLanguage(config.language); // đổi ngôn ngữ cho toàn bộ cây con ở lần render này
  const [invertByCell, setInvertByCell] = useState<Record<number, boolean>>({});
  const [cineByCell, setCineByCell] = useState<Record<number, boolean>>({});
  const [cellInfo, setCellInfo] = useState<Record<number, StackInfo>>({});

  const [tagOpen, setTagOpen] = useState(false);
  const [tagImageId, setTagImageId] = useState<string | null>(null);

  const [hotkeys, setHotkeys] = useState<HotkeyMap>(() => loadHotkeys());
  const [prefOpen, setPrefOpen] = useState(false);
  const reverseMap = useMemo(() => buildReverseMap(hotkeys), [hotkeys]);
  const runActionRef = useRef<(a: HotkeyAction) => void>(() => {});

  const [messageApi, contextHolder] = message.useMessage();
  const [modal, modalHolder] = Modal.useModal();

  // Tra series theo UID (phục vụ click/kéo-thả gán vào ô).
  const seriesByUid = useMemo(() => {
    const m = new Map<string, SeriesEntry>();
    for (const study of studies) for (const s of study.series) m.set(s.seriesInstanceUID, s);
    return m;
  }, [studies]);

  const cellMeta = useMemo(() => {
    const m: Record<number, CellMeta> = {};
    for (const [k, uid] of Object.entries(cellAssign)) {
      const s = seriesByUid.get(uid);
      if (s) {
        m[Number(k)] = {
          patientName: maskPatient ? MASK : patientLabel(s),
          modality: s.modality || '??',
          description: seriesLabel(s),
        };
      }
    }
    return m;
  }, [cellAssign, seriesByUid, maskPatient]);

  // Khởi tạo Cornerstone + engine 1 lần.
  useEffect(() => {
    let engine: ViewerEngine | null = null;
    let disposed = false;
    (async () => {
      await initCornerstone();
      if (disposed) return;
      engine = new ViewerEngine();
      engine.init(configRef.current.annotationColor);
      engine.setActiveMouseTool(null); // mặc định: con trỏ (chưa tác động ảnh)
      engine.onInfo((idx, info) => {
        setCellInfoStore(idx, info); // lát/W-L: ngoài React (cine nhanh)
        // trang chính chỉ cần biết tổng số ảnh (bật/tắt nút cine)
        setCellInfo((prev) => (prev[idx]?.total === info.total ? prev : { ...prev, [idx]: info }));
      });
      engine.onActiveChange((idx) => setActiveCell(idx));
      engineRef.current = engine;
      setReady(true);
    })();
    return () => {
      disposed = true;
      engine?.destroy();
      engineRef.current = null;
    };
  }, []);

  // Khớp layout + nạp series đã gán cho từng ô. Chạy khi layout/gán ô đổi.
  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine) return;
    const count = cellCount(layout);
    const elements = Array.from({ length: count }, (_, i) => cellEls.current[i] ?? null);
    engine.setLayout(elements);

    for (let i = 0; i < count; i++) {
      const uid = cellAssign[i];
      if (!uid) {
        loadedRef.current[i] = '';
        continue;
      }
      const series = seriesByUid.get(uid);
      const key = series ? `${uid}:${series.imageIds.length}` : uid;
      if (loadedRef.current[i] === key) continue;
      if (series) {
        loadedRef.current[i] = key;
        const start = startIndexRef.current[i] ?? 0;
        delete startIndexRef.current[i];
        void engine.loadSeriesToCell(i, series.imageIds, start);
        // nạp trước cả series vào RAM (đã nạp/đang nạp thì bỏ qua) + báo tiến trình
        void prefetchSeries(uid, series.imageIds);
      }
    }
    // ô vượt quá layout hiện tại -> quên để lần sau mở rộng nạp lại.
    for (const key of Object.keys(loadedRef.current)) {
      if (Number(key) >= count) loadedRef.current[Number(key)] = '';
    }
    engine.resize();
  }, [ready, layout, cellAssign, seriesByUid]);

  // Bật/tắt đồng bộ các ô.
  useEffect(() => {
    if (ready) engineRef.current?.setSyncOptions(config.sync);
  }, [ready, config.sync]);

  // Đổi mục đồng bộ -> lưu cá nhân hoá cho lần sau.
  const handleSyncChange = useCallback((sync: SyncOptions) => {
    setConfig((prev) => {
      const next = { ...prev, sync };
      saveConfig(next);
      return next;
    });
  }, []);

  // Resize viewport khi khung lưới đổi kích thước (maximize, cửa sổ, fullscreen).
  // Cornerstone resize = gán canvas.width (XOÁ canvas) rồi mới vẽ lại ở khung kế tiếp -> mỗi lần
  // gọi là 1 khung đen. Vì vậy chỉ resize SAU KHI ngừng kéo (debounce); trong lúc kéo canvas cũ
  // được CSS co giãn nên không bị nháy.
  useEffect(() => {
    const el = gridWrapRef.current;
    if (!el) return;
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => engineRef.current?.resize(), configRef.current.resizeDelayMs);
    });
    ro.observe(el);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, [ready]);

  useEffect(() => {
    engineRef.current?.resize();
  }, [maximizedCell]);

  /**
   * Nạp file. Mặc định THAY cả ca (nút Mở thư mục/Chọn file).
   * opts.append = true (kéo-thả): THÊM vào ca đang có, chỉ tạo thêm thumbnail cho bệnh nhân/series mới
   * rồi cuộn tới thumbnail mới đầu tiên. opts.dropCell: ô được thả vào (thả đúng 1 ảnh -> mở luôn vào ô đó).
   */
  const handlePickFiles = useCallback(
    async (picked: File[], opts?: { append?: boolean; dropCell?: number | null }) => {
      if (!picked.length) return;
      const append = !!opts?.append && allInstancesRef.current.length > 0;
      setLoading(true);
      try {
        // Ảnh thường (jpg/png...) -> bọc thành DICOM Secondary Capture, đi chung luồng với DICOM.
        const plain = picked.filter(isPlainImage);
        const files = plain.length
          ? [
              ...picked.filter((f) => !isPlainImage(f)),
              ...(await imagesToDicomFiles(plain, {
                // DICOM mặc định ASCII -> nhãn không dấu để khỏi lỗi font
                patientName: 'Anh ngoai',
                patientId: '',
                description: 'Anh khong phai DICOM',
              })),
            ]
          : picked;

        if (!append) {
          loadedRef.current = {};
          resetSeriesLoader();
          setCellAssign({});
          setStudies([]);
          allInstancesRef.current = [];
        }
        let fresh = await parseDicomFiles(files);

        // bỏ file đã nạp từ trước (cùng tên + dung lượng + ngày sửa)
        const keyOf = (f: File | null) => (f ? `${f.name}|${f.size}|${f.lastModified}` : '');
        const have = new Set(allInstancesRef.current.map((i) => keyOf(getDicomFileForImageId(i.imageId))));
        const seenNow = new Set<string>();
        fresh = fresh.filter((i) => {
          const k = keyOf(getDicomFileForImageId(i.imageId));
          if (have.has(k) || seenNow.has(k + i.imageId.split('?frame=')[1])) return false;
          seenNow.add(k + i.imageId.split('?frame=')[1]);
          return true;
        });
        if (fresh.length === 0) {
          messageApi.warning(
            append && files.length > 0
              ? t('Các file này đã có trong danh sách hoặc không phải DICOM.')
              : t('Không tìm thấy file DICOM hợp lệ trong lựa chọn.'),
          );
          return;
        }

        const oldUids = new Set(allInstancesRef.current.map((i) => i.seriesInstanceUID));
        const all = [...allInstancesRef.current, ...fresh];
        allInstancesRef.current = all;
        const tree = buildHierarchy(all);
        const seriesList = tree.flatMap((s) => s.series);

        if (!append) {
          const grid = defaultLayoutFor(seriesList[0]?.modality ?? '', configRef.current.defaultLayout);
          const count = cellCount(grid);
          const assign: Record<number, string> = {};
          seriesList.slice(0, count).forEach((s, i) => (assign[i] = s.seriesInstanceUID));
          setStudies(tree);
          setInvertByCell({});
          setCineByCell({});
          setCellInfo({});
          clearCellInfoStore();
          setMaximizedCell(null);
          setActiveCell(0);
          engineRef.current?.setActiveCell(0);
          setCellAssign(assign);
          setLayoutState(grid);
          messageApi.success(tf('Đã nạp {n} ảnh / {s} series.', { n: fresh.length, s: seriesList.length }));
          return;
        }

        // ---- Thả thêm vào ca đang xem ----
        setStudies(tree);
        const firstNew = seriesList.find((s) => !oldUids.has(s.seriesInstanceUID));
        const touched = firstNew ?? seriesList.find((s) => s.seriesInstanceUID === fresh[0].seriesInstanceUID);
        if (touched) setScrollTo({ uid: touched.seriesInstanceUID, nonce: Date.now() });
        messageApi.success(tf('Đã thêm {n} ảnh.', { n: fresh.length }));

        // Thả đúng 1 file lên 1 ô -> mở luôn ảnh đó ở ô đó.
        const cell = opts?.dropCell;
        if (picked.length === 1 && cell != null) {
          const target = fresh[0];
          const series = seriesList.find((s) => s.seriesInstanceUID === target.seriesInstanceUID);
          if (series) {
            const current = cellAssign_current.current[cell];
            const replacing = !!current && current !== series.seriesInstanceUID;
            if (replacing && configRef.current.confirmReplaceOnDrop) {
              const ok = await modal.confirm({
                title: t('Thay ảnh đang xem?'),
                content: t('Ô này đang xem một series khác. Thay bằng ảnh vừa thả?'),
                okText: t('Thay'),
                cancelText: t('Giữ nguyên'),
              });
              if (!ok) return;
            }
            startIndexRef.current[cell] = Math.max(0, series.imageIds.indexOf(target.imageId));
            loadedRef.current[cell] = ''; // ép nạp lại ô này
            setCellAssign((prev) => ({ ...prev, [cell]: series.seriesInstanceUID }));
            handleActivateRef.current(cell);
          }
        }
      } catch (err) {
        messageApi.error(tf('Lỗi khi đọc file DICOM: {e}', { e: (err as Error).message }));
      } finally {
        setLoading(false);
      }
    },
    [messageApi, modal],
  );

  // DEV: ?demo=1 -> nạp /public/sample.dcm (file BN thật, KHÔNG commit - xem .gitignore).
  useEffect(() => {
    if (!ready || !import.meta.env.DEV) return;
    if (!new URLSearchParams(window.location.search).has('demo')) return;
    (async () => {
      try {
        const res = await fetch('/sample.dcm');
        if (!res.ok) return;
        const blob = await res.blob();
        void handlePickFiles([new File([blob], 'sample.dcm', { type: 'application/dicom' })]);
      } catch {
        /* không có file mẫu */
      }
    })();
  }, [ready, handlePickFiles]);

  // Kích thước nút thanh công cụ: đặt ở :root vì menu "..." và nhóm nút hiện trong popover nằm ngoài .pacs-root.
  useEffect(() => {
    const size = config.toolbarButtonSize;
    const root = document.documentElement.style;
    root.setProperty('--pacs-btn-size', `${size}px`);
    root.setProperty('--pacs-btn-icon', `${Math.round(size * 0.47)}px`);
  }, [config.toolbarButtonSize]);

  // Cấu hình theo người dùng lưu ở BE: mỗi lần lưu cục bộ thì đẩy lên (gom 0,6 giây) để ngồi máy nào cũng giống nhau.
  useEffect(() => {
    const warn = (e: Error) => messageApi.warning(`Không lưu được cấu hình lên máy chủ: ${e.message}`);
    onConfigSaved((cfg) => queueUserSave({ config: JSON.stringify(cfg) }, warn));
    onHotkeysSaved((map) => queueUserSave({ hotkeys: JSON.stringify(map) }, warn));
    return () => {
      onConfigSaved(null);
      onHotkeysSaved(null);
    };
  }, [messageApi]);

  /** Sau khi có token: nạp mặc định hệ thống + cấu hình cá nhân từ BE. Lần đầu (BE chưa có) thì đẩy bản đang dùng ở máy này lên. */
  const syncSettings = useCallback(
    async (token: string) => {
      setViewerToken(token);
      setIsAdmin(tokenIsAdmin(token));
      try {
        const remote = await fetchSettings(token);
        setSystemDefaults(parseObject<ViewerConfig>(remote.system));
        const userCfg = parseObject<ViewerConfig>(remote.config);
        const userHk = parseObject<HotkeyMap>(remote.hotkeys);
        const cfg = userCfg ? mergeConfig(baseConfig(), userCfg) : loadConfig();
        const hk = userHk ? { ...DEFAULT_HOTKEYS, ...userHk } : loadHotkeys();
        saveConfig(cfg, false);
        saveHotkeys(hk, false);
        configRef.current = cfg;
        setConfig(cfg);
        setHotkeys(hk);
        engineRef.current?.setAnnotationColor(cfg.annotationColor);
        if (!userCfg && hasLocalConfig()) queueUserSave({ config: JSON.stringify(cfg) });
        if (!userHk && hasLocalHotkeys()) queueUserSave({ hotkeys: JSON.stringify(hk) });
      } catch (e) {
        messageApi.warning(`Chưa nạp được cấu hình từ máy chủ, dùng cấu hình trên máy này: ${(e as Error).message}`);
      }
    },
    [messageApi],
  );

  // Mở từ app Web (double click ca chụp): nhận studyId + token qua postMessage rồi tải ảnh từ BE.
  useEffect(() => {
    if (!ready) return;
    return listenForOpenStudy((m) => {
      void syncSettings(m.token);
      (async () => {
        try {
          const t0 = performance.now();
          const sec = (t: number) => ((t - t0) / 1000).toFixed(2) + ' s';
          setStudyLoadText('Đang tải ảnh của ca chụp...');
          const files = await loadStudyFiles(m.studyId, m.token, (d, n) => setStudyLoadText(`Đang tải ảnh ${d}/${n}...`));
          const t1 = performance.now();
          if (files.length === 0) {
            messageApi.warning('Ca chụp chưa có ảnh.');
            return;
          }
          const mb = files.reduce((a, f) => a + f.size, 0) / 1048576;
          // Ảnh đầu tiên được vẽ lên viewport (sự kiện của Cornerstone), dùng để đo "tới lúc nhìn thấy ảnh"
          const onRendered = () => {
            eventTarget.removeEventListener(CsEvents.IMAGE_RENDERED, onRendered);
            const t3 = performance.now();
            console.info(`[PACS timing] ảnh hiện ra trên viewport: tổng ${sec(t3)} (xử lý sau khi tải: ${((t3 - t1) / 1000).toFixed(2)} s)`);
          };
          eventTarget.addEventListener(CsEvents.IMAGE_RENDERED, onRendered);
          await handlePickFiles(files);
          const t2 = performance.now();
          console.info(
            `[PACS timing] tải ${files.length} ảnh, ${mb.toFixed(1)} MB: ${sec(t1)} (${(mb / ((t1 - t0) / 1000)).toFixed(1)} MB/s); đọc/nạp vào viewer: ${((t2 - t1) / 1000).toFixed(2)} s`,
          );
        } catch (e) {
          messageApi.error((e as Error).message);
        } finally {
          setStudyLoadText(null);
        }
      })();
    });
  }, [ready, handlePickFiles, messageApi, syncSettings]);

  // ---- Handlers ----

  const handleActivate = useCallback((idx: number) => {
    engineRef.current?.setActiveCell(idx);
    setActiveCell(idx);
  }, []);
  handleActivateRef.current = handleActivate;
  cellAssign_current.current = cellAssign;

  const handleToggleMaximize = useCallback((idx: number) => {
    setMaximizedCell((prev) => (prev === idx ? null : idx));
  }, []);

  const selectSeriesToActiveCell = useCallback(
    (series: SeriesEntry) => {
      setCellAssign((prev) => ({ ...prev, [activeCell]: series.seriesInstanceUID }));
    },
    [activeCell],
  );

  const handleDropSeries = useCallback((cellIndex: number, uid: string) => {
    setCellAssign((prev) => ({ ...prev, [cellIndex]: uid }));
  }, []);

  const handleSetLayout = useCallback(
    (grid: LayoutGrid) => {
      setMaximizedCell(null);
      // nếu đang trống nhưng đã có series -> gán series đầu vào ô 0.
      setLayoutState(grid);
      if (Object.keys(cellAssign).length === 0 && seriesByUid.size > 0) {
        const first = studies[0]?.series[0];
        if (first) setCellAssign({ 0: first.seriesInstanceUID });
      }
    },
    [cellAssign, seriesByUid, studies],
  );

  const handleToolChange = useCallback((tool: ToolbarTool) => {
    engineRef.current?.setActiveMouseTool(tool === 'Pointer' ? null : tool);
    setActiveTool(tool);
  }, []);

  const handleToggleInvert = useCallback(() => {
    setInvertByCell((prev) => {
      const next = !prev[activeCell];
      engineRef.current?.setInvert(next);
      return { ...prev, [activeCell]: next };
    });
  }, [activeCell]);

  const handleToggleCine = useCallback(() => {
    setCineByCell((prev) => {
      const next = !prev[activeCell];
      if (next) engineRef.current?.playCine(configRef.current.cineFps, cineReverseRef.current);
      else engineRef.current?.stopCine();
      return { ...prev, [activeCell]: next };
    });
  }, [activeCell]);

  const [cineReverse, setCineReverse] = useState(false);
  const cineReverseRef = useRef(false);
  const handleCineReverse = useCallback(
    (rev: boolean) => {
      setCineReverse(rev);
      cineReverseRef.current = rev;
      if (cineByCell[activeCell]) engineRef.current?.playCine(configRef.current.cineFps, rev);
    },
    [cineByCell, activeCell],
  );

  const handleCineFps = useCallback(
    (fps: number) => {
      setConfig((prev) => {
        const next = { ...prev, cineFps: fps };
        saveConfig(next);
        return next;
      });
      configRef.current = { ...configRef.current, cineFps: fps };
      if (cineByCell[activeCell]) engineRef.current?.playCine(fps, cineReverseRef.current); // đang chạy -> áp tốc độ mới ngay
    },
    [cineByCell, activeCell],
  );

  const handleReset = useCallback(() => {
    engineRef.current?.reset();
    setInvertByCell((prev) => ({ ...prev, [activeCell]: false }));
  }, [activeCell]);

  const handleToggleRefLines = useCallback(() => {
    setRefLines((prev) => {
      engineRef.current?.setReferenceLinesEnabled(!prev);
      return !prev;
    });
  }, []);

  /** Tên gợi nhớ cho file tải/in: BN_series_lát. */
  const activeLabel = useCallback(() => {
    const s = seriesByUid.get(cellAssign[activeCell] ?? '');
    const idx = getCellInfoStore(activeCell)?.index ?? 0;
    const base = safeName(`${s && !maskPatient ? patientLabel(s) : 'image'}_${s ? seriesLabel(s) : ''}`);
    return { series: s, base, slice: idx + 1 };
  }, [seriesByUid, cellAssign, activeCell, maskPatient]);

  const handleDownload = useCallback(
    async (kind: DownloadKind) => {
      const eng = engineRef.current;
      if (!eng) return;
      const { series, base, slice } = activeLabel();
      try {
        if (kind === 'png') {
          const canvas = await eng.captureActive();
          const blob = canvas && (await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png')));
          if (blob) saveBlob(blob, `${base}_${slice}.png`);
        } else if (kind === 'dcm') {
          const id = eng.getActiveImageId();
          const file = id ? getDicomFileForImageId(id) : null;
          if (file) saveBlob(file, `${base}_${slice}.dcm`);
        } else if (series) {
          const seen = new Set<string>();
          const entries: { name: string; file: File }[] = [];
          for (const id of series.imageIds) {
            const file = getDicomFileForImageId(id);
            if (!file || seen.has(file.name + file.size)) continue;
            seen.add(file.name + file.size);
            entries.push({ name: `${String(entries.length + 1).padStart(4, '0')}_${file.name}`, file });
          }
          messageApi.info(tf('Đang nén {n} file...', { n: entries.length }));
          saveBlob(await zipFiles(entries), `${base}.zip`);
        }
      } catch (err) {
        messageApi.error((err as Error).message);
      }
    },
    [activeLabel, messageApi],
  );

  const handlePrint = useCallback(async () => {
    const canvas = await engineRef.current?.captureActive();
    if (!canvas) return;
    printImage(canvas.toDataURL('image/png'), activeLabel().base);
  }, [activeLabel]);

  const handleShowTags = useCallback(() => {
    setTagImageId(engineRef.current?.getActiveImageId() ?? null);
    setTagOpen(true);
  }, []);

  const handleFullscreen = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }, []);

  const registerCell = useCallback((index: number, el: HTMLDivElement | null) => {
    cellEls.current[index] = el;
  }, []);

  const handleSavePreferences = useCallback((hk: HotkeyMap, cfg: ViewerConfig) => {
    setHotkeys(hk);
    saveHotkeys(hk);
    setConfig(cfg);
    saveConfig(cfg);
    engineRef.current?.setAnnotationColor(cfg.annotationColor);
    setPrefOpen(false);
  }, []);

  // Điều phối phím tắt -> gọi đúng handler (gán mỗi render để không bị closure cũ).
  runActionRef.current = (action: HotkeyAction) => {
    const eng = engineRef.current;
    if (!eng) return;
    if (action.startsWith('tool:')) {
      handleToolChange(action.slice(5) as MouseToolName);
      return;
    }
    switch (action) {
      case 'invert': handleToggleInvert(); break;
      case 'flipH': eng.flipHorizontal(); break;
      case 'flipV': eng.flipVertical(); break;
      case 'rotate90': eng.rotate90(); break;
      case 'fit': eng.fitActive(); break;
      case 'reset': handleReset(); break;
      case 'deleteSelected': eng.deleteSelectedAnnotations(); break;
      case 'clear': eng.clearMeasurements(); break;
      case 'cine': handleToggleCine(); break;
      case 'sync': handleSyncChange(anySync(configRef.current.sync) ? SYNC_NONE : SYNC_ALL); break;
      case 'refLines': handleToggleRefLines(); break;
      case 'overlay': setShowOverlay((v) => !v); break;
      case 'tags': handleShowTags(); break;
      case 'fullscreen': handleFullscreen(); break;
      case 'nextImage': eng.scrollActiveBy(1); break;
      case 'prevImage': eng.scrollActiveBy(-1); break;
      case 'firstImage': eng.scrollActiveToEdge('first'); break;
      case 'lastImage': eng.scrollActiveToEdge('last'); break;
      case 'layout1x1': handleSetLayout({ rows: 1, cols: 1 }); break;
      case 'layout2x2': handleSetLayout({ rows: 2, cols: 2 }); break;
      case 'preferences': setPrefOpen(true); break;
    }
  };

  // Handler phím tắt toàn cục. Bỏ qua khi đang mở Tùy chọn hoặc đang gõ trong ô nhập.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (prefOpen) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const combo = eventToHotkey(e);
      if (!combo) return;
      const action = reverseMap[combo];
      if (!action) return;
      e.preventDefault();
      runActionRef.current(action);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reverseMap, prefOpen]);

  // ---- Kéo-thả file từ máy vào viewer ----
  const isFileDrag = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');
  const onDragEnter = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    dragDepth.current++;
    setDragging(true);
  };
  const onDragOver = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };
  const onDragLeave = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };
  const onDrop = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    const cellEl = (e.target as HTMLElement).closest('[data-cell]');
    const dropCell = cellEl ? Number(cellEl.getAttribute('data-cell')) : null;
    // entries phải lấy ngay trong handler; đọc nội dung thì chạy async
    void filesFromDrop(e.dataTransfer).then((files) => handlePickFiles(files, { append: true, dropCell }));
  };

  const hasImages = studies.length > 0;
  const activeInfo = cellInfo[activeCell];
  const activeSeriesUID = cellAssign[activeCell] ?? null;

  return (
    <div
      className="pacs-root"
      ref={rootRef}
      style={{ ['--pacs-overlay-color' as string]: config.overlayColor, ['--pacs-thumb-w' as string]: `${config.thumbWidth}px` }}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {contextHolder}
      {modalHolder}
      {dragging && <div className="pacs-drop-overlay">{t('Thả file / thư mục DICOM vào đây')}</div>}
      <Toolbar
        disabled={!ready || !hasImages}
        activeTool={activeTool}
        sync={config.sync}
        toolbarConfig={config.toolbar}
        buttonSize={config.toolbarButtonSize}
        onSyncChange={handleSyncChange}
        refLines={refLines}
        onToggleRefLines={handleToggleRefLines}
        invert={!!invertByCell[activeCell]}
        cinePlaying={!!cineByCell[activeCell]}
        canCine={(activeInfo?.total ?? 0) > 1}
        layout={layout}
        onPickFiles={handlePickFiles}
        onToolChange={handleToolChange}
        onSetLayout={handleSetLayout}
        onToggleInvert={handleToggleInvert}
        onFlipH={() => engineRef.current?.flipHorizontal()}
        onFlipV={() => engineRef.current?.flipVertical()}
        onRotate90={() => engineRef.current?.rotate90()}
        onReset={handleReset}
        onDeleteSelected={() => engineRef.current?.deleteSelectedAnnotations()}
        onClearAll={() => engineRef.current?.clearMeasurements()}
        onToggleCine={handleToggleCine}
        cineFps={config.cineFps}
        onCineFps={handleCineFps}
        cineReverse={cineReverse}
        onCineReverse={handleCineReverse}
        onFullscreen={handleFullscreen}
        onShowTags={handleShowTags}
        onDownload={handleDownload}
        onPrint={handlePrint}
        showOverlay={showOverlay}
        onToggleOverlay={() => setShowOverlay((v) => !v)}
        maskPatient={maskPatient}
        onToggleMask={() => setMaskPatient((v) => !v)}
        onShowPreferences={() => setPrefOpen(true)}
      />

      <div className="pacs-body">
        <SeriesPanel
          studies={studies}
          activeSeriesUID={activeSeriesUID}
          maskPatient={maskPatient}
          scrollTo={scrollTo}
          showProgress={config.showSeriesProgress}
          showCount={config.showSeriesCount}
          showDesc={config.showSeriesDesc}
          onSelectSeries={selectSeriesToActiveCell}
        />

        <div className="pacs-viewport-wrap">
          {loading && (
            <div className="pacs-load-strip" />
          )}
          {studyLoadText && (
            <div className="pacs-center-loading">
              <Spin size="large" />
              <div>{studyLoadText}</div>
            </div>
          )}
          <div className="pacs-spin-wrap">
            <div className="pacs-grid-wrap" ref={gridWrapRef}>
              <ViewportGrid
        showDropHint={hasImages}
                showOverlay={showOverlay}
                grid={layout}
                activeCell={activeCell}
                maximizedCell={maximizedCell}
                cellMeta={cellMeta}
                cellInfo={cellInfo}
                registerCell={registerCell}
                onActivate={handleActivate}
                onToggleMaximize={handleToggleMaximize}
                onDropSeries={handleDropSeries}
              />
            </div>
          </div>
        </div>
      </div>

      <DicomTagModal open={tagOpen} imageId={tagImageId} onClose={() => setTagOpen(false)} />
      <PreferencesModal
        open={prefOpen}
        hotkeys={hotkeys}
        config={config}
        onClose={() => setPrefOpen(false)}
        onSave={handleSavePreferences}
        isAdmin={isAdmin}
        onSaveSystem={async (cfg) => {
          await saveSystemSettings(JSON.stringify(cfg));
          setSystemDefaults(cfg);
        }}
        onClearSystem={async () => {
          await saveSystemSettings(null);
          setSystemDefaults(null);
        }}
        onResetPersonal={async () => {
          await resetUserSettings();
          const cfg = baseConfig();
          saveConfig(cfg, false);
          saveHotkeys({ ...DEFAULT_HOTKEYS }, false);
          configRef.current = cfg;
          setConfig(cfg);
          setHotkeys({ ...DEFAULT_HOTKEYS });
          engineRef.current?.setAnnotationColor(cfg.annotationColor);
        }}
      />
    </div>
  );
}
