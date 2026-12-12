import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../model/i18n';
import { Button, Checkbox, Dropdown, Popover, Slider, Tooltip } from 'antd';
import { anySync, SYNC_ALL, SYNC_NONE, type SyncOptions } from '../model/config';
import { groupIconNode } from '../model/toolbarIcons';
import { TOOLBAR_UNITS, type ToolbarConfig } from '../model/toolbarUnits';
import {
  FolderOpenOutlined,
  FileImageOutlined,
  ZoomInOutlined,
  SwapOutlined,
  RotateRightOutlined,
  SyncOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  ReloadOutlined,
  FullscreenOutlined,
  ScissorOutlined,
  SettingOutlined,
  LinkOutlined,
  DownloadOutlined,
  PrinterOutlined,
  EyeOutlined,
  EyeInvisibleOutlined,
  EllipsisOutlined,
} from '@ant-design/icons';
import type { ToolbarTool } from '../tools/toolGroup';
import { LAYOUT_PRESETS, cellCount, sameLayout, type LayoutGrid } from '../model/layout';
import {
  IconCursor,
  IconWindowLevel,
  IconPan,
  IconMagnify,
  IconLength,
  IconAngle,
  IconRectROI,
  IconEllipseROI,
  IconProbe,
  IconInvert,
  IconClear,
  IconTag,
  IconLayout,
  IconReferenceLines,
  IconOverlay,
} from './icons';

export type DownloadKind = 'png' | 'dcm' | 'series';

export interface ToolbarProps {
  disabled: boolean;
  activeTool: ToolbarTool;
  invert: boolean;
  cinePlaying: boolean;
  canCine: boolean;
  layout: LayoutGrid;
  sync: SyncOptions;
  toolbarConfig: ToolbarConfig;
  /** Kích thước nút (px): đổi thì tính lại số nút vừa 2 dòng. */
  buttonSize: number;
  onSyncChange: (o: SyncOptions) => void;
  refLines: boolean;
  onToggleRefLines: () => void;
  onPickFiles: (files: File[]) => void;
  onToolChange: (tool: ToolbarTool) => void;
  onSetLayout: (grid: LayoutGrid) => void;
  onToggleInvert: () => void;
  onFlipH: () => void;
  onFlipV: () => void;
  onRotate90: () => void;
  onReset: () => void;
  onDeleteSelected: () => void;
  onClearAll: () => void;
  onToggleCine: () => void;
  cineFps: number;
  onCineFps: (fps: number) => void;
  cineReverse: boolean;
  onCineReverse: (rev: boolean) => void;
  onFullscreen: () => void;
  onShowTags: () => void;
  onDownload: (kind: DownloadKind) => void;
  onPrint: () => void;
  onShowPreferences: () => void;
  showOverlay: boolean;
  onToggleOverlay: () => void;
  maskPatient: boolean;
  onToggleMask: () => void;
}

interface ToolDef {
  name: ToolbarTool;
  label: string;
  icon: React.ReactNode;
}

const MOUSE_TOOL_DEFS: ToolDef[] = [
  { name: 'Pointer', label: 'Con trỏ (chỉ chọn, không tác động ảnh)', icon: <IconCursor /> },
  { name: 'WindowLevel', label: 'Sáng tối / tương phản (W/L)', icon: <IconWindowLevel /> },
  { name: 'Zoom', label: 'Phóng to / thu nhỏ', icon: <ZoomInOutlined /> },
  { name: 'Pan', label: 'Kéo ảnh', icon: <IconPan /> },
  { name: 'Magnify', label: 'Kính lúp', icon: <IconMagnify /> },
  { name: 'PlanarRotate', label: 'Xoay tự do (kéo chuột)', icon: <SyncOutlined /> },
  { name: 'Length', label: 'Đo chiều dài', icon: <IconLength /> },
  { name: 'Angle', label: 'Đo góc', icon: <IconAngle /> },
  { name: 'RectangleROI', label: 'ROI chữ nhật', icon: <IconRectROI /> },
  { name: 'EllipticalROI', label: 'ROI elip', icon: <IconEllipseROI /> },
  { name: 'Probe', label: 'Điểm đo (HU / giá trị)', icon: <IconProbe /> },
];

const SYNC_ITEMS: { key: keyof SyncOptions; label: string }[] = [
  { key: 'voi', label: 'Đồng bộ sáng tối - tương phản' },
  { key: 'zoom', label: 'Đồng bộ zoom' },
  { key: 'rotate', label: 'Đồng bộ xoay' },
  { key: 'pan', label: 'Đồng bộ kéo thả' },
  { key: 'scroll', label: 'Đồng bộ cuộn ảnh (theo vị trí lát)' },
];

function LayoutPicker({ layout, onSetLayout }: { layout: LayoutGrid; onSetLayout: (g: LayoutGrid) => void }) {
  const content = (
    <div className="pacs-layout-grid-pick">
      {LAYOUT_PRESETS.map((g) => (
        <Tooltip key={`${g.rows}x${g.cols}`} title={`${g.cols}×${g.rows}`}>
          <Button
            type={sameLayout(g, layout) ? 'primary' : 'default'}
            icon={<IconLayout cols={g.cols} rows={g.rows} size={20} />}
            onClick={() => onSetLayout(g)}
          />
        </Tooltip>
      ))}
    </div>
  );
  return (
    <Popover content={content} title={t('Bố cục')} trigger="click" placement="bottom">
      <Tooltip title={t('Bố cục (layout)')}>
        <Button type="text" icon={<IconLayout cols={layout.cols} rows={layout.rows} size={20} />} />
      </Tooltip>
    </Popover>
  );
}

export function Toolbar(props: ToolbarProps) {
  const {
    disabled,
    activeTool,
    invert,
    cinePlaying,
    canCine,
    layout,
    sync,
    toolbarConfig,
    buttonSize,
    onSyncChange,
    refLines,
    onToggleRefLines,
    onPickFiles,
    onToolChange,
    onSetLayout,
    onToggleInvert,
    onFlipH,
    onFlipV,
    onRotate90,
    onReset,
    onDeleteSelected,
    onClearAll,
    onToggleCine,
    cineFps,
    onCineFps,
    cineReverse,
    onCineReverse,
    onFullscreen,
    onShowTags,
    onDownload,
    onPrint,
    onShowPreferences,
    showOverlay,
    onToggleOverlay,
    maskPatient,
    onToggleMask,
  } = props;

  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ''; // cho phép chọn lại cùng thư mục/file
    if (files.length) onPickFiles(files);
  };

  const toolBtn = (tool: ToolDef) => (
    <Tooltip key={tool.name} title={t(tool.label)}>
      <Button
        type={activeTool === tool.name ? 'primary' : 'text'}
        icon={tool.icon}
        disabled={disabled}
        onClick={() => onToolChange(tool.name)}
      />
    </Tooltip>
  );
  const toolDef = (name: string) => MOUSE_TOOL_DEFS.find((d) => d.name === name)!;

  /** Nội dung từng nút theo id (khớp TOOLBAR_UNITS). */
  const nodes: Record<string, React.ReactNode> = {
    DeleteSelected: (
      <Tooltip title={t('Xoá phép đo đang chọn (bấm vào phép đo để chọn)')}>
        <Button type="text" icon={<ScissorOutlined />} disabled={disabled} onClick={onDeleteSelected} />
      </Tooltip>
    ),
    ClearAll: (
      <Tooltip title={t('Xoá tất cả phép đo')}>
        <Button type="text" icon={<IconClear />} disabled={disabled} onClick={onClearAll} />
      </Tooltip>
    ),
    Invert: (
      <Tooltip title={t('Đảo màu (âm bản)')}>
        <Button type={invert ? 'primary' : 'text'} icon={<IconInvert />} disabled={disabled} onClick={onToggleInvert} />
      </Tooltip>
    ),
    FlipH: (
      <Tooltip title={t('Lật ngang')}>
        <Button type="text" icon={<SwapOutlined />} disabled={disabled} onClick={onFlipH} />
      </Tooltip>
    ),
    FlipV: (
      <Tooltip title={t('Lật dọc')}>
        <Button type="text" icon={<SwapOutlined rotate={90} />} disabled={disabled} onClick={onFlipV} />
      </Tooltip>
    ),
    Rotate90: (
      <Tooltip title={t('Xoay 90°')}>
        <Button type="text" icon={<RotateRightOutlined />} disabled={disabled} onClick={onRotate90} />
      </Tooltip>
    ),
    Reset: (
      <Tooltip title={t('Về mặc định (ô đang chọn)')}>
        <Button type="text" icon={<ReloadOutlined />} disabled={disabled} onClick={onReset} />
      </Tooltip>
    ),
    Layout: <LayoutPicker layout={layout} onSetLayout={onSetLayout} />,
    Sync: (
      <Popover
        trigger="click"
        placement="bottom"
        title={t('Đồng bộ giữa các ô')}
        content={
          <div className="pacs-sync-menu">
            {SYNC_ITEMS.map((it) => (
              <Checkbox key={it.key} checked={sync[it.key]} onChange={(e) => onSyncChange({ ...sync, [it.key]: e.target.checked })}>
                {t(it.label)}
              </Checkbox>
            ))}
            <div className="pacs-sync-actions">
              <Button size="small" onClick={() => onSyncChange({ ...SYNC_ALL })}>
                {t('Đồng bộ tất')}
              </Button>
              <Button size="small" onClick={() => onSyncChange({ ...SYNC_NONE })}>
                {t('Hủy đồng bộ tất')}
              </Button>
            </div>
          </div>
        }
      >
        <Tooltip title={t('Đồng bộ các ô')}>
          <Button type={anySync(sync) ? 'primary' : 'text'} icon={<LinkOutlined />} disabled={disabled || cellCount(layout) < 2} />
        </Tooltip>
      </Popover>
    ),
    RefLines: (
      <Tooltip title={t('Đường tham chiếu giữa các series')}>
        <Button type={refLines ? 'primary' : 'text'} icon={<IconReferenceLines />} disabled={disabled || cellCount(layout) < 2} onClick={onToggleRefLines} />
      </Tooltip>
    ),
    Cine: (
      <Popover
        trigger="click"
        placement="bottom"
        title={t('Tốc độ cine')}
        content={
          <div className="pacs-cine-speed">
            <Button block type={cinePlaying ? 'default' : 'primary'} icon={cinePlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />} onClick={onToggleCine} style={{ marginBottom: 10 }}>
              {cinePlaying ? t('Dừng cine') : t('Chạy cine')}
            </Button>
            <Button block type={cineReverse ? 'primary' : 'default'} onClick={() => onCineReverse(!cineReverse)} style={{ marginBottom: 6 }}>
              {cineReverse ? '◀ ' : '▶ '}
              {t('Đảo chiều')}
            </Button>
            <Slider min={1} max={60} value={cineFps} onChange={onCineFps} tooltip={{ open: false }} />
            <div className="pacs-cine-fps">{cineFps} {t('ảnh/giây')}</div>
            <div className="pacs-cine-presets">
              {[5, 10, 20, 30, 60].map((f) => (
                <Button key={f} size="small" type={cineFps === f ? 'primary' : 'default'} onClick={() => onCineFps(f)}>
                  {f}
                </Button>
              ))}
            </div>
          </div>
        }
      >
        <Tooltip title={t('Cine: chạy/dừng và tốc độ')}>
          <Button type={cinePlaying ? 'primary' : 'text'} icon={cinePlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />} disabled={disabled || !canCine} />
        </Tooltip>
      </Popover>
    ),
    Overlay: (
      <Tooltip title={t('Hiện/ẩn thông tin 4 góc ảnh')}>
        <Button type={showOverlay ? 'text' : 'primary'} icon={<IconOverlay />} disabled={disabled} onClick={onToggleOverlay} />
      </Tooltip>
    ),
    Mask: (
      <Tooltip title={maskPatient ? t('Hiện thông tin người bệnh') : t('Ẩn thông tin người bệnh (*****)')}>
        <Button type={maskPatient ? 'primary' : 'text'} icon={maskPatient ? <EyeInvisibleOutlined /> : <EyeOutlined />} disabled={disabled} onClick={onToggleMask} />
      </Tooltip>
    ),
    Tags: (
      <Tooltip title={t('Thông tin DICOM (tag)')}>
        <Button type="text" icon={<IconTag />} disabled={disabled} onClick={onShowTags} />
      </Tooltip>
    ),
    Download: (
      <Dropdown
        trigger={['click']}
        disabled={disabled}
        menu={{
          items: [
            { key: 'png', label: t('Ảnh đang xem (PNG)') },
            { key: 'dcm', label: t('Ảnh đang xem (DICOM gốc)') },
            { key: 'series', label: t('Cả series (DICOM, .zip)') },
          ],
          onClick: ({ key }) => onDownload(key as DownloadKind),
        }}
      >
        <Button type="text" icon={<DownloadOutlined />} disabled={disabled} />
      </Dropdown>
    ),
    Print: (
      <Tooltip title={t('In ảnh đang chọn')}>
        <Button type="text" icon={<PrinterOutlined />} disabled={disabled} onClick={onPrint} />
      </Tooltip>
    ),
    Fullscreen: (
      <Tooltip title={t('Toàn màn hình')}>
        <Button type="text" icon={<FullscreenOutlined />} onClick={onFullscreen} />
      </Tooltip>
    ),
    Settings: (
      <Tooltip title={t('Tùy chọn (phím tắt)')}>
        <Button type="text" icon={<SettingOutlined />} onClick={onShowPreferences} />
      </Tooltip>
    ),
    Open: (
      <Dropdown
        trigger={['click']}
        menu={{
          items: [
            { key: 'folder', icon: <FolderOpenOutlined />, label: t('Mở thư mục') },
            { key: 'files', icon: <FileImageOutlined />, label: t('Chọn file') },
          ],
          onClick: ({ key }) => (key === 'folder' ? folderInputRef : filesInputRef).current?.click(),
        }}
      >
        <Button type="primary" icon={<FolderOpenOutlined />} />
      </Dropdown>
    ),
  };
  for (const d of MOUSE_TOOL_DEFS) nodes[d.name] = toolBtn(d);
  void toolDef;

  // ---- Gom nhóm theo cấu hình cá nhân ----
  interface Token {
    key: string;
    node: React.ReactNode;
  }
  const groupsById = new Map(toolbarConfig.groups.map((g) => [g.id, g]));
  const activeIds = new Set<string>([activeTool]);
  if (invert) activeIds.add('Invert');
  if (refLines) activeIds.add('RefLines');
  if (cinePlaying) activeIds.add('Cine');
  if (maskPatient) activeIds.add('Mask');
  if (!showOverlay) activeIds.add('Overlay');
  if (anySync(sync)) activeIds.add('Sync');

  const mainTokens: Token[] = [];
  const groupMembers = new Map<string, string[]>();
  for (const u of TOOLBAR_UNITS) {
    if (u.pinned) continue;
    const gid = toolbarConfig.placement[u.id];
    if (gid && groupsById.has(gid)) {
      const members = groupMembers.get(gid);
      if (members) members.push(u.id);
      else {
        groupMembers.set(gid, [u.id]);
        mainTokens.push({ key: `g:${gid}`, node: null }); // chỗ giữ vị trí nhóm: ở nút đầu tiên của nhóm
      }
    } else {
      mainTokens.push({ key: u.id, node: nodes[u.id] });
    }
  }
  for (const tok of mainTokens) {
    if (!tok.key.startsWith('g:')) continue;
    const gid = tok.key.slice(2);
    const ids = groupMembers.get(gid) ?? [];
    tok.node = (
      <Popover
        trigger="click"
        placement="bottom"
        title={groupsById.get(gid)?.name}
        content={<div className="pacs-more-grid">{ids.map((id) => <span key={id} className="pacs-unit">{nodes[id]}</span>)}</div>}
      >
        <Tooltip title={groupsById.get(gid)?.name}>
          <Button type={ids.some((id) => activeIds.has(id)) ? 'primary' : 'text'} icon={groupIconNode(groupsById.get(gid)?.icon)} disabled={disabled} />
        </Tooltip>
      </Popover>
    );
  }
  const pinned = TOOLBAR_UNITS.filter((u) => u.pinned);

  // ---- Tối đa 2 dòng: nút dư vào menu "..." ----
  const barRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(0);
  const signature = mainTokens.map((x) => x.key).join('|');

  useEffect(() => {
    setHidden(0); // cấu hình nhóm đổi -> tính lại từ đầu
  }, [signature, buttonSize]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    let lastWidth = bar.clientWidth;
    const ro = new ResizeObserver(() => {
      if (bar.clientWidth !== lastWidth) {
        lastWidth = bar.clientWidth;
        setHidden(0);
      }
    });
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  // Sau mỗi lần vẽ: còn quá 2 dòng thì đẩy thêm 1 nút vào menu "...", lặp tới khi vừa (chạy trước khi trình duyệt vẽ).
  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar || hidden >= mainTokens.length) return;
    const tops = Array.from(bar.querySelectorAll<HTMLElement>('[data-unit]'))
      .map((e) => e.getBoundingClientRect().top)
      .sort((a, b) => a - b);
    let rows = 0;
    let last = -1e9;
    for (const top of tops) {
      if (top - last > 20) {
        rows++;
        last = top;
      }
    }
    if (rows > 2) setHidden(hidden + 1);
  });

  const visible = mainTokens.slice(0, mainTokens.length - hidden);
  const overflow = mainTokens.slice(mainTokens.length - hidden);

  return (
    <div className="pacs-topbar" ref={barRef}>
      {/* Logo: đặt file ở public/assets/images/logo.png (bản React sẽ lấy từ assets/images/logo.png). */}
      <img className="pacs-logo" src="/assets/images/logo.png" alt="logo" onError={(e) => (e.currentTarget.style.display = 'none')} />
      <span className="pacs-brand">PACS Viewer</span>

      {visible.map((tok) => (
        <span key={tok.key} className="pacs-unit" data-unit>
          {tok.node}
        </span>
      ))}
      {overflow.length > 0 && (
        <span className="pacs-unit" data-unit>
          <Popover
            trigger="click"
            placement="bottom"
            title={t('Thêm công cụ')}
            content={<div className="pacs-more-grid">{overflow.map((tok) => <span key={tok.key} className="pacs-unit">{tok.node}</span>)}</div>}
          >
            <Tooltip title={t('Thêm công cụ')}>
              <Button type="text" icon={<EllipsisOutlined />} />
            </Tooltip>
          </Popover>
        </span>
      )}
      {pinned.map((u) => (
        <span key={u.id} className="pacs-unit" data-unit>
          {nodes[u.id]}
        </span>
      ))}
      <input ref={folderInputRef} type="file" multiple hidden webkitdirectory="" onChange={handleInputChange} />
      <input ref={filesInputRef} type="file" multiple hidden onChange={handleInputChange} />
    </div>
  );
}
