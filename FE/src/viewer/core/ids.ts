// Định danh dùng chung cho rendering engine / viewport / tool group.
export const RENDERING_ENGINE_ID = 'PACS_RENDERING_ENGINE';
export const TOOL_GROUP_ID = 'PACS_TOOL_GROUP';

/**
 * ID viewport theo chỉ số ô (ổn định): ô 0 luôn là PACS_VP_0.
 * Nhờ ID ổn định, khi đổi layout (vd 2x2 -> 1x1) ô 0 giữ nguyên ảnh đang xem.
 */
export const viewportIdForCell = (cellIndex: number) => `PACS_VP_${cellIndex}`;

/** Số ô tối đa (giới hạn an toàn cho layout). */
export const MAX_CELLS = 9;
