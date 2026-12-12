import { useEffect, useMemo, useState } from 'react';
import { t, tf } from '../model/i18n';
import { Modal, Input, Table, Empty } from 'antd';
import { readAllTags, type TagRow } from '../data/dicomTags';
import { getDicomFileForImageId } from '../data/dicomFileParser';

interface DicomTagModalProps {
  open: boolean;
  imageId: string | null;
  onClose: () => void;
}

export function DicomTagModal({ open, imageId, onClose }: DicomTagModalProps) {
  const [rows, setRows] = useState<TagRow[]>([]);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !imageId) return;
    setError('');
    setRows([]);
    const file = getDicomFileForImageId(imageId);
    if (!file) {
      setError(t('Không tìm thấy file nguồn của ảnh này.'));
      return;
    }
    let cancelled = false;
    readAllTags(file)
      .then((r) => {
        if (!cancelled) setRows(r);
      })
      .catch((e) => {
        if (!cancelled) setError(tf('Lỗi đọc tag: {e}', { e: (e as Error).message }));
      });
    return () => {
      cancelled = true;
    };
  }, [open, imageId]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.tag.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.value.toLowerCase().includes(q));
  }, [rows, filter]);

  return (
    <Modal title={t('Thông tin DICOM (tag)')} open={open} onCancel={onClose} footer={null} width={720}>
      <Input.Search
        placeholder={t('Lọc theo tag / tên / giá trị...')}
        allowClear
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        style={{ marginBottom: 12 }}
      />
      {error ? (
        <Empty description={error} />
      ) : (
        <Table<TagRow>
          size="small"
          rowKey={(r) => r.tag}
          dataSource={filtered}
          pagination={false}
          scroll={{ y: 460 }}
          columns={[
            { title: 'Tag', dataIndex: 'tag', width: 120, className: 'pacs-tag-mono' },
            { title: t('Tên'), dataIndex: 'name', width: 180 },
            { title: 'VR', dataIndex: 'vr', width: 50 },
            { title: t('Giá trị'), dataIndex: 'value', ellipsis: true },
          ]}
        />
      )}
    </Modal>
  );
}
