import { useEffect, useMemo, useState } from 'react';
import { t } from '../model/i18n';
import { Modal, Select, Button, Tabs, ColorPicker, Switch, Slider, Input, Popover, Tooltip, Popconfirm, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { GROUP_ICONS, groupIconNode } from '../model/toolbarIcons';
import { TOOLBAR_UNITS } from '../model/toolbarUnits';
import {
  HOTKEY_DEFS,
  DEFAULT_HOTKEYS,
  eventToHotkey,
  type HotkeyMap,
  type HotkeyAction,
} from '../model/hotkeys';
import { baseConfig, getSystemDefaults, type ViewerConfig } from '../model/config';
import { LAYOUT_PRESETS, type LayoutGrid, type ModalityGroup } from '../model/layout';

interface PreferencesModalProps {
  open: boolean;
  hotkeys: HotkeyMap;
  config: ViewerConfig;
  onClose: () => void;
  onSave: (hotkeys: HotkeyMap, config: ViewerConfig) => void;
  /** Tài khoản quản trị: được đặt mặc định cấp hệ thống. */
  isAdmin: boolean;
  onSaveSystem: (config: ViewerConfig) => Promise<void>;
  onClearSystem: () => Promise<void>;
  /** Xoá cấu hình cá nhân trên máy chủ, quay về mặc định hệ thống. */
  onResetPersonal: () => Promise<void>;
}

const KEY_DISPLAY: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};
const showKey = (k: string) => KEY_DISPLAY[k] ?? k;

const layoutValue = (g: LayoutGrid) => `${g.rows}x${g.cols}`;
const LAYOUT_OPTIONS = LAYOUT_PRESETS.map((g) => ({ value: layoutValue(g), label: `${g.cols} × ${g.rows}` }));
const parseLayout = (v: string): LayoutGrid => {
  const [rows, cols] = v.split('x').map(Number);
  return { rows, cols };
};

const MODALITY_ROWS: { group: ModalityGroup; label: string; hint: string }[] = [
  { group: 'xq', label: 'X-quang / Siêu âm / Nội soi', hint: 'DX, CR, XA, RF, US, ES, MG' },
  { group: 'ct', label: 'CT / MR / PET', hint: 'CT, MR, PT, NM' },
  { group: 'other', label: 'Loại khác', hint: '' },
];

export function PreferencesModal({ open, hotkeys, config, onClose, onSave, isAdmin, onSaveSystem, onClearSystem, onResetPersonal }: PreferencesModalProps) {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      message.success(ok);
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const [draft, setDraft] = useState<HotkeyMap>(hotkeys);
  const [cfgDraft, setCfgDraft] = useState<ViewerConfig>(config);
  const [capturing, setCapturing] = useState<HotkeyAction | null>(null);
  const [tab, setTab] = useState('personal');

  // Nạp lại bản nháp mỗi lần mở.
  useEffect(() => {
    if (open) {
      setDraft(hotkeys);
      setCfgDraft(config);
      setCapturing(null);
    }
  }, [open, hotkeys, config]);

  // Bắt phím khi đang chờ gán cho 1 action.
  useEffect(() => {
    if (!capturing) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setCapturing(null);
        return;
      }
      const combo = eventToHotkey(e);
      if (!combo) return; // mới nhấn phím bổ trợ -> chờ tiếp
      setDraft((prev) => ({ ...prev, [capturing]: combo }));
      setCapturing(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [capturing]);

  // Các phím bị trùng (gán cho >1 action) để tô đỏ cảnh báo.
  const duplicates = useMemo(() => {
    const count: Record<string, number> = {};
    for (const a of Object.keys(draft) as HotkeyAction[]) {
      const k = draft[a];
      if (k) count[k] = (count[k] ?? 0) + 1;
    }
    return new Set(Object.keys(count).filter((k) => count[k] > 1));
  }, [draft]);

  const personalTab = (
    <div>
      <div className="pacs-pref-sub">{t('Cấu hình riêng cho bạn, lưu trên trình duyệt này.')}</div>

      <div className="pacs-pref-title">{t('Phép đo')}</div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Màu phép đo mặc định')}</span>
        <ColorPicker
          value={cfgDraft.annotationColor}
          showText
          onChangeComplete={(c) => setCfgDraft((p) => ({ ...p, annotationColor: c.toHexString() }))}
        />
        <Button size="small" onClick={() => setCfgDraft((p) => ({ ...p, annotationColor: baseConfig().annotationColor }))}>
          {t('Mặc định (vàng)')}
        </Button>
      </div>

      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Hiện thanh tiến trình nạp ảnh theo series')}</span>
        <Switch
          checked={cfgDraft.showSeriesProgress}
          onChange={(v) => setCfgDraft((p) => ({ ...p, showSeriesProgress: v }))}
        />
      </div>

      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Hỏi trước khi thay ảnh đang xem khi kéo-thả ảnh vào ô')}</span>
        <Switch
          checked={cfgDraft.confirmReplaceOnDrop}
          onChange={(v) => setCfgDraft((p) => ({ ...p, confirmReplaceOnDrop: v }))}
        />
      </div>

      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Màu chữ thông tin ở 4 góc ảnh')}</span>
        <ColorPicker
          value={cfgDraft.overlayColor}
          showText
          onChangeComplete={(c) => setCfgDraft((p) => ({ ...p, overlayColor: c.toHexString() }))}
        />
        <Button size="small" onClick={() => setCfgDraft((p) => ({ ...p, overlayColor: baseConfig().overlayColor }))}>
          {t('Mặc định')}
        </Button>
      </div>

      <div className="pacs-pref-title" style={{ marginTop: 20 }}>
        {t('Thumbnail series')}
      </div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Kích thước thumbnail')}</span>
        <Slider
          min={80}
          max={220}
          step={10}
          style={{ width: 200 }}
          value={cfgDraft.thumbWidth}
          onChange={(v) => setCfgDraft((p) => ({ ...p, thumbWidth: v }))}
        />
        <span>{cfgDraft.thumbWidth}px</span>
      </div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Hiện số series ở thẻ bệnh nhân')}</span>
        <Switch checked={cfgDraft.showSeriesCount} onChange={(v) => setCfgDraft((p) => ({ ...p, showSeriesCount: v }))} />
      </div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Hiện tư thế/mô tả series (vd CHEST PA)')}</span>
        <Switch checked={cfgDraft.showSeriesDesc} onChange={(v) => setCfgDraft((p) => ({ ...p, showSeriesDesc: v }))} />
      </div>

      <div className="pacs-pref-title" style={{ marginTop: 20 }}>
        {t('Khi đổi kích thước cửa sổ')}
      </div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Vẽ lại ảnh sau khi ngừng kéo (giây)')}</span>
        <Slider
          min={0}
          max={3}
          step={0.1}
          style={{ width: 200 }}
          value={cfgDraft.resizeDelayMs / 1000}
          onChange={(v) => setCfgDraft((p) => ({ ...p, resizeDelayMs: Math.round(v * 1000) }))}
        />
        <span>{(cfgDraft.resizeDelayMs / 1000).toFixed(1)}s</span>
      </div>

      <div className="pacs-pref-title" style={{ marginTop: 20 }}>
        {t('Bố cục mặc định khi mở ca')}
      </div>
      {MODALITY_ROWS.map((row) => (
        <div key={row.group} className="pacs-pref-row wide">
          <span className="pacs-pref-label">
            {t(row.label)}
            {row.hint && <span className="pacs-pref-hint"> ({row.hint})</span>}
          </span>
          <Select
            value={layoutValue(cfgDraft.defaultLayout[row.group])}
            style={{ width: 120 }}
            options={LAYOUT_OPTIONS}
            onChange={(v) =>
              setCfgDraft((p) => ({ ...p, defaultLayout: { ...p.defaultLayout, [row.group]: parseLayout(v) } }))
            }
          />
        </div>
      ))}

      <div className="pacs-pref-title" style={{ marginTop: 20 }}>
        {t('Ngôn ngữ')}
      </div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Ngôn ngữ giao diện')}</span>
        <Select
          value={cfgDraft.language}
          style={{ width: 200 }}
          onChange={(v) => setCfgDraft((p) => ({ ...p, language: v }))}
          options={[
            { value: 'vi', label: 'Tiếng Việt' },
            { value: 'en', label: 'English' },
          ]}
        />
      </div>

      <div className="pacs-pref-title" style={{ marginTop: 20 }}>
        {t('Đồng bộ giữa các máy')}
      </div>
      <div className="pacs-pref-sub">{t('Cấu hình cá nhân được lưu trên máy chủ theo tài khoản, đăng nhập ở máy nào cũng giống nhau.')}</div>
      <Popconfirm
        title={t('Xoá toàn bộ cấu hình cá nhân và quay về mặc định hệ thống?')}
        okText={t('Xoá')}
        cancelText={t('Huỷ')}
        onConfirm={() => run(async () => { await onResetPersonal(); onClose(); }, t('Đã quay về mặc định hệ thống'))}
      >
        <Button danger loading={busy}>{t('Quay về mặc định hệ thống')}</Button>
      </Popconfirm>
    </div>
  );

  const tb = cfgDraft.toolbar;
  const setToolbar = (next: typeof tb) => setCfgDraft((p) => ({ ...p, toolbar: next }));
  const toolbarTab = (
    <div>
      <div className="pacs-pref-sub">
        {t('Gom các nút ít dùng vào menu để thanh công cụ gọn. Nút để "Hiện độc lập" luôn nằm trên thanh. Thanh công cụ tối đa 2 dòng, nút dư tự vào menu "...".')}
      </div>
      <div className="pacs-pref-title">{t('Kích thước nút')}</div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">{t('Kích thước nút trên thanh công cụ')}</span>
        <Slider
          min={28}
          max={56}
          step={2}
          style={{ width: 200 }}
          value={cfgDraft.toolbarButtonSize}
          onChange={(v) => setCfgDraft((p) => ({ ...p, toolbarButtonSize: v }))}
        />
        <span>{cfgDraft.toolbarButtonSize}px</span>
      </div>

      <div className="pacs-pref-title" style={{ marginTop: 20 }}>{t('Nhóm (menu)')}</div>
      {tb.groups.map((g) => (
        <div key={g.id} className="pacs-pref-row wide">
          <Input
            style={{ width: 220 }}
            value={g.name}
            maxLength={30}
            onChange={(e) => setToolbar({ ...tb, groups: tb.groups.map((x) => (x.id === g.id ? { ...x, name: e.target.value } : x)) })}
          />
          <Popover
            trigger="click"
            placement="bottomLeft"
            title={t('Chọn icon cho nhóm')}
            content={
              <div className="pacs-icon-pick">
                {GROUP_ICONS.map((ic) => (
                  <Tooltip key={ic.id} title={ic.label}>
                    <Button
                      type={(g.icon ?? 'Appstore') === ic.id ? 'primary' : 'text'}
                      icon={ic.node}
                      onClick={() => setToolbar({ ...tb, groups: tb.groups.map((x) => (x.id === g.id ? { ...x, icon: ic.id } : x)) })}
                    />
                  </Tooltip>
                ))}
              </div>
            }
          >
            <Button icon={groupIconNode(g.icon)} title={t('Icon của nhóm')} />
          </Popover>
          <Button
            danger
            icon={<DeleteOutlined />}
            title={t('Xoá nhóm (các nút trong nhóm trở về hiện độc lập)')}
            onClick={() => setToolbar({ groups: tb.groups.filter((x) => x.id !== g.id), placement: Object.fromEntries(Object.entries(tb.placement).filter(([, v]) => v !== g.id)) })}
          />
        </div>
      ))}
      <Button
        icon={<PlusOutlined />}
        onClick={() => setToolbar({ ...tb, groups: [...tb.groups, { id: `g${Date.now()}`, name: t('Nhóm mới') }] })}
      >
        {t('Thêm nhóm')}
      </Button>

      <div className="pacs-pref-title" style={{ marginTop: 20 }}>
        {t('Vị trí từng nút')}
      </div>
      <div className="pacs-pref-grid">
        {TOOLBAR_UNITS.filter((u) => !u.pinned).map((u) => (
          <div key={u.id} className="pacs-pref-row">
            <span className="pacs-pref-label">{t(u.label)}</span>
            <Select
              style={{ width: 160 }}
              value={tb.groups.some((g) => g.id === tb.placement[u.id]) ? tb.placement[u.id] : ''}
              options={[{ value: '', label: t('Hiện độc lập') }, ...tb.groups.map((g) => ({ value: g.id, label: g.name }))]}
              onChange={(v) => {
                const placement = { ...tb.placement };
                if (v) placement[u.id] = v;
                else delete placement[u.id];
                setToolbar({ ...tb, placement });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );

  const systemTab = (
    <div>
      <div className="pacs-pref-sub">
        {t('Mặc định cho mọi người dùng. Mỗi người vẫn có thể tự chỉnh riêng; ai chưa chỉnh mục nào thì dùng mặc định này.')}
      </div>
      <div className="pacs-pref-row wide">
        <span className="pacs-pref-label">
          {getSystemDefaults() ? t('Đang có mặc định hệ thống') : t('Chưa đặt mặc định hệ thống (dùng mặc định của phần mềm)')}
        </span>
      </div>
      <div className="pacs-pref-row wide">
        <Popconfirm
          title={t('Đặt cấu hình đang chỉnh ở tab Cá nhân và Thanh công cụ làm mặc định cho mọi người dùng?')}
          okText={t('Đặt mặc định')}
          cancelText={t('Huỷ')}
          onConfirm={() => run(() => onSaveSystem(cfgDraft), t('Đã đặt mặc định hệ thống'))}
        >
          <Button type="primary" loading={busy}>
            {t('Đặt cấu hình hiện tại làm mặc định hệ thống')}
          </Button>
        </Popconfirm>
        <Button loading={busy} onClick={() => run(onClearSystem, t('Đã bỏ mặc định hệ thống'))}>
          {t('Bỏ mặc định hệ thống')}
        </Button>
      </div>
    </div>
  );

  const hotkeyTab = (
    <div>
      <div className="pacs-pref-sub">{t('Bấm vào ô phím rồi nhấn tổ hợp mong muốn (Esc để huỷ).')}</div>
      <div className="pacs-pref-grid">
        {HOTKEY_DEFS.map((def) => {
          const key = draft[def.action];
          const isDup = key && duplicates.has(key);
          return (
            <div key={def.action} className="pacs-pref-row">
              <span className="pacs-pref-label">{t(def.label)}</span>
              <button
                type="button"
                className={`pacs-pref-key${capturing === def.action ? ' capturing' : ''}${isDup ? ' dup' : ''}`}
                onClick={() => setCapturing(def.action)}
                title={isDup ? t('Phím bị trùng với chức năng khác') : ''}
              >
                {capturing === def.action ? '…' : showKey(key) || '—'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <Modal
      title={t('Tùy chọn')}
      open={open}
      onCancel={onClose}
      width={780}
      footer={[
        <Button
          key="reset"
          type="link"
          style={{ float: 'left', paddingLeft: 0 }}
          onClick={() => (tab === 'hotkeys' ? setDraft({ ...DEFAULT_HOTKEYS }) : setCfgDraft(baseConfig()))}
        >
          {t('Khôi phục mặc định')}
        </Button>,
        <Button key="cancel" onClick={onClose}>
          {t('Huỷ')}
        </Button>,
        <Button key="save" type="primary" onClick={() => onSave(draft, cfgDraft)}>
          {t('Lưu')}
        </Button>,
      ]}
    >
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'personal', label: t('Cá nhân'), children: personalTab },
          { key: 'toolbar', label: t('Thanh công cụ'), children: toolbarTab },
          { key: 'hotkeys', label: t('Phím tắt'), children: hotkeyTab },
          ...(isAdmin ? [{ key: 'system', label: t('Hệ thống'), children: systemTab }] : []),
        ]}
      />
    </Modal>
  );
}
