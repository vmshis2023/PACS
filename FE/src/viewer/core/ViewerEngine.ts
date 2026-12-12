import { RenderingEngine, Enums, eventTarget, getRenderingEngine, metaData, type Types } from '@cornerstonejs/core';
import {
  ToolGroupManager,
  SynchronizerManager,
  synchronizers,
  annotation,
  Enums as csToolsEnums,
} from '@cornerstonejs/tools';
import { RENDERING_ENGINE_ID, TOOL_GROUP_ID, viewportIdForCell } from './ids';
import { setupToolGroup, applyPrimaryTool, setReferenceLines, type MouseToolName } from '../tools/toolGroup';
import { hexToRgb, anySync, SYNC_NONE, type SyncOptions } from '../model/config';

const { ViewportType, Events } = Enums;

const SYNC_VOI_ID = 'PACS_SYNC_VOI';
const SYNC_VIEW_ID = 'PACS_SYNC_VIEW';
const SYNC_SCROLL_ID = 'PACS_SYNC_SCROLL';

const worldMean = (pts: number[][]) =>
  [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);

const AUTO_TEXT_TOOLS = ['Length', 'Angle', 'RectangleROI', 'EllipticalROI'];

interface TextBoxAnnotation {
  data?: {
    handles?: {
      points?: number[][];
      textBox?: { worldPosition?: number[]; hasMoved?: boolean; _auto?: number[]; _user?: boolean; _offset?: number[] };
    };
  };
}

interface PlaneModule {
  imagePositionPatient?: number[];
  rowCosines?: number[];
  columnCosines?: number[];
  frameOfReferenceUID?: string;
}

export interface StackInfo {
  index: number;
  total: number;
  windowCenter: number;
  windowWidth: number;
}

interface StoredStack {
  imageIds: string[];
  index: number;
}

/**
 * Hạ tầng Cornerstone cho N viewport stack 2D (theo layout lưới).
 * Một RenderingEngine + một ToolGroup dùng chung; mỗi ô = 1 viewport ID ổn định PACS_VP_<i>.
 * UI chỉ gọi method ở đây, không đụng trực tiếp Cornerstone.
 */
export class ViewerEngine {
  private renderingEngine: RenderingEngine | null = null;
  private cellElements: (HTMLDivElement | null)[] = [];
  private enabledCells = new Set<number>();
  private cellStacks = new Map<number, StoredStack>();
  private activeCell = 0;

  private onInfoCb?: (cellIndex: number, info: StackInfo) => void;
  private onActiveCb?: (cellIndex: number) => void;

  /** Khởi tạo engine + tool group (gọi 1 lần sau initCornerstone). */
  init(annotationColor: string) {
    this.renderingEngine = new RenderingEngine(RENDERING_ENGINE_ID);
    setupToolGroup();
    this.setAnnotationColor(annotationColor);
    eventTarget.addEventListener(csToolsEnums.Events.ANNOTATION_COMPLETED, this.handleAnnotationCompleted);
  }

  /**
   * Hộp chữ giá trị (mm, diện tích...) mặc định nằm khá xa phép đo. Ta đặt nó sát phép đo NGAY TỪ KHI VẼ
   * (cập nhật sau mỗi lần Cornerstone vẽ annotation) nên không bị nhảy vị trí khi nhả chuột.
   * Hộp nào người dùng tự kéo đi thì để yên.
   */
  private handleAnnotationRendered = (e: Event) => {
    const { element, viewportId } = (e as CustomEvent).detail as { element: HTMLDivElement; viewportId: string };
    const vp = this.renderingEngine?.getViewport(viewportId) as Types.IStackViewport | undefined;
    if (!vp) return;
    let changed = false;
    for (const toolName of AUTO_TEXT_TOOLS) {
      for (const ann of annotation.state.getAnnotations(toolName, element) ?? []) {
        if (this.placeTextBox(vp, toolName, ann as unknown as TextBoxAnnotation)) changed = true;
      }
    }
    if (changed) vp.render();
  };

  /** Vẽ xong: chốt khoảng lệch hộp chữ theo toạ độ THẾ GIỚI -> zoom/pan thì hộp chữ co giãn cùng phép đo, không đổi góc. */
  private handleAnnotationCompleted = (e: Event) => {
    const ann = (e as CustomEvent).detail?.annotation as TextBoxAnnotation | undefined;
    const tb = ann?.data?.handles?.textBox;
    const points = ann?.data?.handles?.points;
    if (!tb?.worldPosition || !points?.length) return;
    const mid = worldMean(points);
    tb._offset = tb.worldPosition.map((v, i) => v - mid[i]);
  };

  private placeTextBox(vp: Types.IStackViewport, toolName: string, ann: TextBoxAnnotation): boolean {
    const tb = ann.data?.handles?.textBox;
    const points = ann.data?.handles?.points;
    if (!tb || !points || points.length < 2) return false;
    const same = (p: number[], q: number[]) => p.every((v, i) => Math.abs(v - q[i]) < 1e-6);
    if (tb._user) return false;
    if (tb._auto && tb.worldPosition && !same(tb.worldPosition, tb._auto)) {
      tb._user = true; // người dùng đã tự kéo hộp chữ
      return false;
    }

    // đã chốt (vẽ xong): giữ lệch cố định trong toạ độ thế giới
    if (tb._offset) {
      const mid = worldMean(points);
      const desiredW = mid.map((v, i) => v + (tb._offset as number[])[i]);
      if (tb._auto && same(desiredW, tb._auto)) return false;
      tb.worldPosition = desiredW;
      tb._auto = [...desiredW];
      tb.hasMoved = true;
      return true;
    }

    const cs = points.map((p) => vp.worldToCanvas(p as Types.Point3));
    const xs = cs.map((p) => p[0]);
    const ys = cs.map((p) => p[1]);
    let target: [number, number];
    if (toolName === 'Length') {
      // hộp lệch về phía không đè lên đường
      const mx = (xs[0] + xs[xs.length - 1]) / 2;
      const my = (ys[0] + ys[ys.length - 1]) / 2;
      const down = (xs[xs.length - 1] - xs[0]) * (ys[ys.length - 1] - ys[0]) > 0;
      target = [mx + 12, down ? my - 34 : my + 10];
    } else if (toolName === 'Angle') {
      target = [xs.reduce((s, v) => s + v, 0) / xs.length + 10, ys.reduce((s, v) => s + v, 0) / ys.length + 8];
    } else {
      // ROI chữ nhật / elip: ngay sát mép phải của hình
      target = [Math.max(...xs) + 6, (Math.min(...ys) + Math.max(...ys)) / 2 - 10];
    }
    const desired = vp.canvasToWorld(target) as number[];
    if (tb._auto && tb.hasMoved && same(desired, tb._auto)) return false;
    tb.worldPosition = desired;
    tb._auto = [...desired];
    tb.hasMoved = true;
    return true;
  }

  // ---- Layout: khớp tập viewport với tập phần tử ô hiện có ----

  /**
   * elements[i] = DOM của ô i. Ô biến mất (co layout) -> disable; ô mới -> enable
   * và khôi phục stack đã lưu (nếu có). React key theo index nên ô 0 giữ nguyên node
   * -> ảnh không bị nạp lại khi đổi layout.
   */
  setLayout(elements: (HTMLDivElement | null)[]) {
    const re = this.renderingEngine;
    if (!re) return;
    const toolGroup = ToolGroupManager.getToolGroup(TOOL_GROUP_ID);
    const newCount = elements.length;
    // Gỡ đồng bộ trước khi disable viewport (tránh synchronizer giữ viewport đã huỷ).
    this.destroySync();

    // 1) Disable ô không còn dùng hoặc đổi phần tử DOM.
    for (const idx of Array.from(this.enabledCells)) {
      const stillSame = idx < newCount && this.cellElements[idx] === elements[idx];
      if (!stillSame) {
        this.detachListeners(this.cellElements[idx]);
        toolGroup?.removeViewports(RENDERING_ENGINE_ID, viewportIdForCell(idx));
        try {
          re.disableElement(viewportIdForCell(idx));
        } catch {
          /* đã disable */
        }
        this.enabledCells.delete(idx);
        if (idx >= newCount) this.cellStacks.delete(idx); // co layout -> bỏ nội dung ô mất đi
      }
    }

    // 2) Enable ô mới.
    for (let idx = 0; idx < newCount; idx++) {
      const element = elements[idx];
      this.cellElements[idx] = element;
      if (!element || this.enabledCells.has(idx)) continue;

      const viewportId = viewportIdForCell(idx);
      re.enableElement({ viewportId, type: ViewportType.STACK, element });
      toolGroup?.addViewport(viewportId, RENDERING_ENGINE_ID);
      this.attachListeners(element);
      this.enabledCells.add(idx);

      const stored = this.cellStacks.get(idx);
      if (stored) {
        const vp = re.getViewport(viewportId) as Types.IStackViewport;
        vp.setStack(stored.imageIds, stored.index).then(() => {
          vp.render();
          this.emitInfo(idx);
        });
      }
    }

    this.cellElements.length = newCount;
    if (this.activeCell >= newCount) this.setActiveCell(0);

    // Dựng lại đồng bộ cho tập ô hiện có.
    this.createSync();
  }

  // ---- Đồng bộ giữa các ô ----

  private syncOptions: SyncOptions = { ...SYNC_NONE };

  /** Chọn các mục đồng bộ giữa các ô (W/L, zoom, kéo, xoay+lật). */
  setSyncOptions(options: SyncOptions) {
    this.syncOptions = { ...options };
    this.destroySync();
    this.createSync();
  }

  // zoom/pan/xoay/lật: tự viết vì createPresentationViewSynchronizer bản này truyền sai bộ chọn.
  private presentationSyncHandler: Parameters<typeof SynchronizerManager.createSynchronizer>[2] = (
    _inst,
    source,
    target,
  ) => {
    const re = getRenderingEngine(target.renderingEngineId);
    const s = re?.getViewport(source.viewportId) as Types.IStackViewport | undefined;
    const t = re?.getViewport(target.viewportId) as Types.IStackViewport | undefined;
    if (!s || !t) return;
    const o = this.syncOptions;
    t.setViewPresentation(
      s.getViewPresentation({
        rotation: o.rotate,
        zoom: o.zoom,
        pan: o.pan,
        flipHorizontal: o.rotate,
        flipVertical: o.rotate,
      }),
    );
    t.render();
  };

  // Cuộn theo vị trí: lát của ô nguồn -> lát gần nhất (theo toạ độ bệnh nhân) ở các ô cùng Frame of Reference.
  private scrollSyncHandler: Parameters<typeof SynchronizerManager.createSynchronizer>[2] = (_inst, source, target) => {
    const re = getRenderingEngine(target.renderingEngineId);
    const s = re?.getViewport(source.viewportId) as Types.IStackViewport | undefined;
    const t = re?.getViewport(target.viewportId) as Types.IStackViewport | undefined;
    if (!s || !t || s === t) return;
    const sId = s.getImageIds()[s.getCurrentImageIdIndex()];
    const sp = sId ? (metaData.get('imagePlaneModule', sId) as PlaneModule | undefined) : undefined;
    if (!sp?.imagePositionPatient || !sp.rowCosines || !sp.columnCosines || !sp.frameOfReferenceUID) return;
    const r = sp.rowCosines, c = sp.columnCosines;
    const n = [r[1] * c[2] - r[2] * c[1], r[2] * c[0] - r[0] * c[2], r[0] * c[1] - r[1] * c[0]];
    const dot = (p: number[]) => n[0] * p[0] + n[1] * p[1] + n[2] * p[2];
    const sPos = dot(sp.imagePositionPatient);
    const ids = t.getImageIds();
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < ids.length; i++) {
      const tp = metaData.get('imagePlaneModule', ids[i]) as PlaneModule | undefined;
      if (!tp?.imagePositionPatient || tp.frameOfReferenceUID !== sp.frameOfReferenceUID) return; // khác hệ toạ độ -> bỏ qua
      const d = Math.abs(dot(tp.imagePositionPatient) - sPos);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0 && best !== t.getCurrentImageIdIndex()) void t.setImageIdIndex(best);
  };

  private createSync() {
    const o = this.syncOptions;
    if (this.enabledCells.size < 2 || !anySync(o)) return;
    const voi = o.voi
      ? synchronizers.createVOISynchronizer(SYNC_VOI_ID, { syncInvertState: false, syncColormap: false })
      : null;
    const view =
      o.zoom || o.pan || o.rotate
        ? SynchronizerManager.createSynchronizer(SYNC_VIEW_ID, Enums.Events.CAMERA_MODIFIED, this.presentationSyncHandler)
        : null;
    const scroll = o.scroll
      ? SynchronizerManager.createSynchronizer(SYNC_SCROLL_ID, Enums.Events.STACK_NEW_IMAGE, this.scrollSyncHandler)
      : null;
    for (const idx of this.enabledCells) {
      const info = { renderingEngineId: RENDERING_ENGINE_ID, viewportId: viewportIdForCell(idx) };
      voi?.add(info);
      view?.add(info);
      scroll?.add(info);
    }
  }

  private destroySync() {
    for (const id of [SYNC_VOI_ID, SYNC_VIEW_ID, SYNC_SCROLL_ID]) {
      if (SynchronizerManager.getSynchronizer(id)) SynchronizerManager.destroySynchronizer(id);
    }
  }

  // ---- Nạp ảnh ----

  async loadSeriesToCell(cellIndex: number, imageIds: string[], startIndex = 0) {
    const re = this.renderingEngine;
    if (!re || !this.enabledCells.has(cellIndex)) return;
    this.cellStacks.set(cellIndex, { imageIds, index: startIndex });
    const vp = re.getViewport(viewportIdForCell(cellIndex)) as Types.IStackViewport;
    await vp.setStack(imageIds, startIndex);
    vp.resetCamera(); // series mới: căn giữa + vừa khung, không giữ zoom/pan của ảnh trước
    // engine/viewport có thể đã bị huỷ trong lúc chờ nạp (đổi layout, reload dev) -> bỏ qua.
    if (this.renderingEngine !== re || !this.enabledCells.has(cellIndex)) return;
    vp.render();
    this.emitInfo(cellIndex);
  }

  // ---- Ô đang chọn ----

  private referenceLines = false;

  setReferenceLinesEnabled(enabled: boolean) {
    this.referenceLines = enabled;
    setReferenceLines(enabled, viewportIdForCell(this.activeCell));
    this.renderingEngine?.render();
  }

  setActiveCell(cellIndex: number) {
    this.activeCell = cellIndex;
    if (this.referenceLines) {
      setReferenceLines(true, viewportIdForCell(cellIndex));
      this.renderingEngine?.render();
    }
    this.onActiveCb?.(cellIndex);
  }

  getActiveCell() {
    return this.activeCell;
  }

  private get activeViewport(): Types.IStackViewport | null {
    const re = this.renderingEngine;
    if (!re || !this.enabledCells.has(this.activeCell)) return null;
    return (re.getViewport(viewportIdForCell(this.activeCell)) as Types.IStackViewport) ?? null;
  }

  getActiveImageId(): string | null {
    const vp = this.activeViewport;
    if (!vp) return null;
    const ids = vp.getImageIds();
    return ids[vp.getCurrentImageIdIndex()] ?? null;
  }

  /**
   * Chụp ô đang chọn thành canvas: ảnh như đang hiển thị (W/L, zoom, xoay...) + lớp phép đo (SVG).
   * Giống nút "xuất ảnh" của các PACS: ra đúng thứ bác sĩ đang nhìn, không phải ảnh gốc.
   */
  async captureActive(): Promise<HTMLCanvasElement | null> {
    const vp = this.activeViewport;
    if (!vp) return null;
    vp.render();
    const src = vp.getCanvas();
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0);

    const el = vp.element;
    const svg = el.querySelector('svg');
    if (svg && el.clientWidth > 0) {
      const clone = svg.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(el.clientWidth));
      clone.setAttribute('height', String(el.clientHeight));
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
      try {
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error('svg'));
          img.src = url;
        });
        ctx.drawImage(img, 0, 0, out.width, out.height);
      } catch {
        /* không vẽ được lớp phép đo -> vẫn trả ảnh gốc */
      }
    }
    return out;
  }

  // ---- Thao tác trên ô đang chọn ----

  /** Gán tool chuột trái; null = chế độ con trỏ (không tác động ảnh). */
  setActiveMouseTool(toolName: MouseToolName | null) {
    applyPrimaryTool(toolName);
  }

  setInvert(invert: boolean) {
    const vp = this.activeViewport;
    if (!vp) return;
    vp.setProperties({ invert });
    vp.render();
  }

  flipHorizontal() {
    const vp = this.activeViewport;
    if (!vp) return;
    vp.setCamera({ flipHorizontal: !vp.getCamera().flipHorizontal });
    vp.render();
  }

  flipVertical() {
    const vp = this.activeViewport;
    if (!vp) return;
    vp.setCamera({ flipVertical: !vp.getCamera().flipVertical });
    vp.render();
  }

  /** Xoay 90° thuận chiều kim đồng hồ (dùng ViewPresentation vì setRotation là protected). */
  rotate90() {
    const vp = this.activeViewport;
    if (!vp) return;
    vp.setViewPresentation({ rotation: (vp.getRotation() + 90) % 360 });
    vp.render();
  }

  reset() {
    const vp = this.activeViewport;
    if (!vp) return;
    vp.resetCamera();
    vp.resetProperties();
    vp.setViewPresentation({ rotation: 0 });
    vp.render();
    this.emitInfo(this.activeCell);
  }

  /** Xoá (các) phép đo đang được chọn. */
  deleteSelectedAnnotations() {
    const selected = annotation.selection.getAnnotationsSelected();
    if (!selected.length) return;
    selected.forEach((uid) => annotation.state.removeAnnotation(uid));
    this.renderingEngine?.render();
  }

  /** Xoá toàn bộ phép đo/annotation rồi vẽ lại. */
  clearMeasurements() {
    annotation.state.removeAllAnnotations();
    this.renderingEngine?.render();
  }

  scrollActiveToIndex(index: number) {
    const vp = this.activeViewport;
    if (!vp) return;
    vp.setImageIdIndex(index);
    vp.render();
  }

  /** Cuộn tương đối (phím mũi tên): delta = +1 ảnh sau, -1 ảnh trước. */
  scrollActiveBy(delta: number) {
    const vp = this.activeViewport;
    if (!vp) return;
    const total = vp.getImageIds().length;
    if (total <= 1) return;
    const next = Math.max(0, Math.min(total - 1, vp.getCurrentImageIdIndex() + delta));
    vp.setImageIdIndex(next);
    vp.render();
  }

  scrollActiveToEdge(which: 'first' | 'last') {
    const vp = this.activeViewport;
    if (!vp) return;
    const total = vp.getImageIds().length;
    if (total === 0) return;
    vp.setImageIdIndex(which === 'first' ? 0 : total - 1);
    vp.render();
  }

  /** Vừa khung: chỉ reset camera (giữ nguyên W/L, xoay, đảo màu). */
  fitActive() {
    const vp = this.activeViewport;
    if (!vp) return;
    vp.resetCamera();
    vp.render();
  }

  // Cine tự viết: Cornerstone playClip mỗi nhịp chỉ nhích 1 lát và chờ render xong nên không bao giờ nhanh
  // hơn tốc độ render. Ở đây theo đồng hồ thực: tới lát = bắt đầu + thời gian * fps (bỏ qua lát nếu máy không kịp).
  private cineRuns = new Map<string, { raf: number }>();

  playCine(framesPerSecond = 20, reverse = false) {
    const vp = this.activeViewport as Types.IStackViewport | undefined;
    if (!vp) return;
    const id = vp.id;
    this.stopCineById(id);
    const total = vp.getImageIds().length;
    if (total < 2) return;
    const fps = Math.max(1, framesPerSecond);
    const startIdx = vp.getCurrentImageIdIndex();
    const t0 = performance.now();
    let busy = false;
    const run = { raf: 0 };
    const tick = () => {
      const steps = Math.floor(((performance.now() - t0) / 1000) * fps) * (reverse ? -1 : 1);
      const target = (((startIdx + steps) % total) + total) % total;
      if (!busy && target !== vp.getCurrentImageIdIndex()) {
        busy = true;
        Promise.resolve(vp.setImageIdIndex(target))
          .catch(() => undefined)
          .finally(() => {
            busy = false;
          });
      }
      run.raf = requestAnimationFrame(tick);
    };
    run.raf = requestAnimationFrame(tick);
    this.cineRuns.set(id, run);
  }

  private stopCineById(id: string) {
    const run = this.cineRuns.get(id);
    if (run) cancelAnimationFrame(run.raf);
    this.cineRuns.delete(id);
  }

  stopCine() {
    const vp = this.activeViewport;
    if (vp) this.stopCineById(vp.id);
  }

  stopAllCine() {
    for (const id of this.cineRuns.keys()) this.stopCineById(id);
  }

  setAnnotationColor(hex: string) {
    const rgb = hexToRgb(hex);
    // QUAN TRỌNG: setDefaultToolStyles GHI ĐÈ toàn bộ config.default (dạng { global: {...} }),
    // nên phải MERGE vào global sẵn có - nếu không sẽ mất lineWidth/textBoxFontSize/markerSize...
    // khiến phép đo mất handle + text giá trị. Đổi mọi màu trạng thái (vẽ, highlight, selected, locked) + màu text.
    const current = annotation.config.style.getDefaultToolStyles();
    annotation.config.style.setDefaultToolStyles({
      ...current,
      global: {
        ...current.global,
        // đủ mọi trạng thái (vẽ / di chuột / đang chọn / khoá) để phép đo luôn đúng màu cấu hình
        color: rgb,
        colorHighlighted: rgb,
        colorSelected: rgb,
        colorLocked: rgb,
        textBoxColor: rgb,
        textBoxColorHighlighted: rgb,
        textBoxColorSelected: rgb,
        textBoxColorLocked: rgb,
      },
    });
    this.renderingEngine?.render();
  }

  resize() {
    this.renderingEngine?.resize(true, true);
  }

  // ---- Sự kiện ----

  onInfo(cb: (cellIndex: number, info: StackInfo) => void) {
    this.onInfoCb = cb;
  }

  onActiveChange(cb: (cellIndex: number) => void) {
    this.onActiveCb = cb;
  }

  private handleStackEvent = (e: Event) => {
    const viewportId = (e as CustomEvent).detail?.viewportId as string | undefined;
    if (!viewportId) return;
    const idx = Number(viewportId.replace('PACS_VP_', ''));
    if (Number.isFinite(idx)) this.emitInfo(idx);
  };

  private attachListeners(el: HTMLDivElement) {
    el.addEventListener(Events.STACK_NEW_IMAGE, this.handleStackEvent);
    el.addEventListener(Events.VOI_MODIFIED, this.handleStackEvent);
    // ANNOTATION_RENDERED được bắn trên chính element của viewport (không phải eventTarget toàn cục)
    el.addEventListener(csToolsEnums.Events.ANNOTATION_RENDERED, this.handleAnnotationRendered);
  }

  private detachListeners(el: HTMLDivElement | null) {
    if (!el) return;
    el.removeEventListener(Events.STACK_NEW_IMAGE, this.handleStackEvent);
    el.removeEventListener(Events.VOI_MODIFIED, this.handleStackEvent);
    el.removeEventListener(csToolsEnums.Events.ANNOTATION_RENDERED, this.handleAnnotationRendered);
  }

  private emitInfo(cellIndex: number) {
    const re = this.renderingEngine;
    if (!re || !this.onInfoCb || !this.enabledCells.has(cellIndex)) return;
    const vp = re.getViewport(viewportIdForCell(cellIndex)) as Types.IStackViewport | undefined;
    if (!vp) return;
    const total = vp.getImageIds().length;
    const index = vp.getCurrentImageIdIndex();
    const { voiRange } = vp.getProperties();
    let windowCenter = 0;
    let windowWidth = 0;
    if (voiRange) {
      windowWidth = voiRange.upper - voiRange.lower;
      windowCenter = voiRange.lower + windowWidth / 2;
    }
    this.onInfoCb(cellIndex, { index, total, windowCenter, windowWidth });
  }

  destroy() {
    this.destroySync();
    this.stopAllCine();
    eventTarget.removeEventListener(csToolsEnums.Events.ANNOTATION_COMPLETED, this.handleAnnotationCompleted);
    for (const el of this.cellElements) this.detachListeners(el);
    ToolGroupManager.destroyToolGroup(TOOL_GROUP_ID);
    this.renderingEngine?.destroy();
    this.renderingEngine = null;
    this.cellElements = [];
    this.enabledCells.clear();
    this.cellStacks.clear();
  }
}
