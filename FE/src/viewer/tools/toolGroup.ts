import {
  addTool,
  ToolGroupManager,
  Enums as csToolsEnums,
  WindowLevelTool,
  PanTool,
  ZoomTool,
  StackScrollTool,
  LengthTool,
  AngleTool,
  RectangleROITool,
  EllipticalROITool,
  ProbeTool,
  MagnifyTool,
  PlanarRotateTool,
  ReferenceLinesTool,
} from '@cornerstonejs/tools';
import { TOOL_GROUP_ID } from '../core/ids';

const { MouseBindings } = csToolsEnums;

/** Các công cụ gắn chuột trái (chọn 1 tại 1 thời điểm). */
export const MOUSE_TOOLS = [
  WindowLevelTool,
  PanTool,
  ZoomTool,
  MagnifyTool,
  PlanarRotateTool,
  LengthTool,
  AngleTool,
  RectangleROITool,
  EllipticalROITool,
  ProbeTool,
] as const;

export type MouseToolName = (typeof MOUSE_TOOLS)[number]['toolName'];

/** Tool cho chuột trái, kèm 'Pointer' = con trỏ (không làm gì với ảnh). */
export type ToolbarTool = MouseToolName | 'Pointer';

const ALL_TOOLS = [...MOUSE_TOOLS, StackScrollTool, ReferenceLinesTool];

let toolsRegistered = false;

/**
 * Tạo (hoặc lấy lại) tool group cho viewer.
 * Mặc định: chuột trái = Window/Level, phải = Zoom, giữa = Pan, lăn = cuộn stack.
 * Các tool đo/kính lúp/xoay nằm passive, bật lên chuột trái khi người dùng chọn.
 */
export function setupToolGroup() {
  if (!toolsRegistered) {
    ALL_TOOLS.forEach((tool) => addTool(tool));
    toolsRegistered = true;
  }

  const existing = ToolGroupManager.getToolGroup(TOOL_GROUP_ID);
  if (existing) return existing;

  const toolGroup = ToolGroupManager.createToolGroup(TOOL_GROUP_ID);
  if (!toolGroup) throw new Error('Không tạo được tool group');

  ALL_TOOLS.forEach((tool) => toolGroup.addTool(tool.toolName));

  // Zoom quanh vị trí con trỏ (đưa chuột tới đâu phóng to chỗ đó). Ảnh mới nạp được căn giữa bằng resetCamera.
  toolGroup.setToolConfiguration(ZoomTool.toolName, { zoomToCenter: false });

  toolGroup.setToolActive(WindowLevelTool.toolName, {
    bindings: [{ mouseButton: MouseBindings.Primary }],
  });
  toolGroup.setToolActive(ZoomTool.toolName, {
    bindings: [{ mouseButton: MouseBindings.Secondary }],
  });
  toolGroup.setToolActive(PanTool.toolName, {
    bindings: [{ mouseButton: MouseBindings.Auxiliary }],
  });
  toolGroup.setToolActive(StackScrollTool.toolName, {
    bindings: [{ mouseButton: MouseBindings.Wheel }],
  });

  return toolGroup;
}

/**
 * Bật/tắt đường tham chiếu: vẽ vị trí lát của ô nguồn (ô đang chọn) lên các ô khác
 * khi cùng hệ toạ độ (Frame of Reference).
 */
export function setReferenceLines(enabled: boolean, sourceViewportId?: string) {
  const toolGroup = ToolGroupManager.getToolGroup(TOOL_GROUP_ID);
  if (!toolGroup) return;
  if (!enabled) {
    toolGroup.setToolDisabled(ReferenceLinesTool.toolName);
    return;
  }
  if (sourceViewportId) {
    toolGroup.setToolConfiguration(ReferenceLinesTool.toolName, { sourceViewportId });
  }
  toolGroup.setToolEnabled(ReferenceLinesTool.toolName);
}

/**
 * Gán tool cho CHUỘT TRÁI. `null` = chế độ con trỏ (trái không làm gì với ảnh).
 * Luôn giữ chuột phải = Zoom, giữa = Pan, lăn = cuộn stack ở mọi chế độ.
 */
export function applyPrimaryTool(toolName: MouseToolName | null) {
  const toolGroup = ToolGroupManager.getToolGroup(TOOL_GROUP_ID);
  if (!toolGroup) return;

  // Gỡ mọi tool khỏi chuột trái.
  MOUSE_TOOLS.forEach((tool) => toolGroup.setToolPassive(tool.toolName));

  // Khôi phục mặc định phải/giữa (vì vòng lặp trên đã làm Zoom/Pan passive).
  toolGroup.setToolActive(ZoomTool.toolName, { bindings: [{ mouseButton: MouseBindings.Secondary }] });
  toolGroup.setToolActive(PanTool.toolName, { bindings: [{ mouseButton: MouseBindings.Auxiliary }] });

  if (!toolName) return; // con trỏ: không gán gì cho chuột trái.

  // Nếu chọn chính Zoom/Pan làm tool trái thì giữ cả binding phải/giữa của nó.
  const keep =
    toolName === ZoomTool.toolName
      ? [{ mouseButton: MouseBindings.Secondary }]
      : toolName === PanTool.toolName
        ? [{ mouseButton: MouseBindings.Auxiliary }]
        : [];
  toolGroup.setToolActive(toolName, { bindings: [...keep, { mouseButton: MouseBindings.Primary }] });
}
