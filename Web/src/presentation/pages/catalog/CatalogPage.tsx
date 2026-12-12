import { useMemo, useState, type ReactNode } from 'react'
import { Alert, App, Button, Card, Form, Input, Select, Space, Spin, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DeleteOutlined, DownloadOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import type { CatalogFieldMeta, CatalogFilter, CatalogLookup, CatalogMeta, CatalogRow } from '@/domain/entities'
import { useCan } from '@/presentation/providers/AuthContext'
import { useCatalogMeta, useCatalogRows, useDeleteCatalogRow, useImportCatalog, useLookups } from '@/presentation/hooks/useAdmin'
import { downloadCsv } from '@/presentation/utils/csv'
import { CatalogFormModal } from './CatalogFormModal'
import { ImportButton } from './ImportButton'

const LookupFilter = ({ field }: { field: CatalogFieldMeta }) => {
  const lookups = useLookups(field.lookup)
  return (
    <Form.Item name={field.column} label={field.label}>
      <Select
        allowClear
        showSearch
        optionFilterProp="label"
        placeholder="Tất cả"
        style={{ width: 200 }}
        options={(lookups.data ?? []).map((l) => ({ value: l.value, label: l.code ? `${l.code} - ${l.label}` : l.label }))}
      />
    </Form.Item>
  )
}

/** Tra nhãn khoá ngoại theo danh mục; mỗi danh mục tải một lần. */
const useLookupMaps = (meta: CatalogMeta) => {
  const names = [...new Set(meta.fields.filter((f) => f.type === 'Lookup' && f.lookup).map((f) => f.lookup!))]
  const a = useLookups(names[0]); const b = useLookups(names[1]); const c = useLookups(names[2]); const d = useLookups(names[3])
  return useMemo(() => {
    const out = new Map<string, CatalogLookup[]>()
    ;[a.data, b.data, c.data, d.data].forEach((data, i) => { if (names[i] && data) out.set(names[i], data) })
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.data, b.data, c.data, d.data, names.join(',')])
}

const cell = (f: CatalogFieldMeta, v: unknown, maps: Map<string, CatalogLookup[]>): ReactNode => {
  if (v === null || v === undefined || v === '') return ''
  if (f.type === 'Select') {
    const label = f.options?.find((o) => o.value === String(v))?.label ?? String(v)
    if (f.column === 'TrangThai') return <Tag color={String(v) === '1' ? 'green' : 'default'}>{label}</Tag>
    return label
  }
  if (f.type === 'Lookup') {
    const l = maps.get(f.lookup!)?.find((x) => x.value === String(v))
    return l ? (l.code ? `${l.code} - ${l.label}` : l.label) : String(v)
  }
  if (f.type === 'DateTime') return new Date(String(v)).toLocaleString('vi-VN')
  if (f.type === 'Decimal') return Number(v).toLocaleString('vi-VN')
  return String(v)
}

interface Props {
  name: string
  /** Nút thêm ở cuối mỗi dòng (ví dụ Phân quyền của nhóm người dùng) */
  rowExtra?: (row: CatalogRow, meta: CatalogMeta) => ReactNode
}

/** Trang danh mục dùng chung: tìm kiếm, danh sách, thêm, sửa, xoá, import, export, dựng theo mô tả máy chủ trả về. */
export const CatalogPage = ({ name, rowExtra }: Props) => {
  const metaQuery = useCatalogMeta(name)
  if (metaQuery.isLoading) return <Spin />
  if (metaQuery.isError || !metaQuery.data) return <Alert type="error" showIcon title={(metaQuery.error as Error)?.message ?? 'Không tải được danh mục'} />
  return <CatalogView key={name} meta={metaQuery.data} rowExtra={rowExtra} />
}

const CatalogView = ({ meta, rowExtra }: { meta: CatalogMeta; rowExtra?: Props['rowExtra'] }) => {
  const { modal, message } = App.useApp()
  const can = useCan()
  const readOnly = meta.readOnly || !can('DANHMUC.SUA')
  const [form] = Form.useForm<Record<string, string | undefined>>()
  const [filter, setFilter] = useState<CatalogFilter>({})
  const [editing, setEditing] = useState<{ open: boolean; row: CatalogRow | null }>({ open: false, row: null })
  const rows = useCatalogRows(meta.name, filter)
  const remove = useDeleteCatalogRow(meta.name)
  const importer = useImportCatalog(meta.name)
  const maps = useLookupMaps(meta)
  const lookupFilters = meta.fields.filter((f) => f.type === 'Lookup' && f.inList).slice(0, 2)
  const labelOf = (row: CatalogRow) => String(row[meta.labelColumn] ?? row[meta.key])

  const confirmDelete = (row: CatalogRow) =>
    modal.confirm({
      title: 'Xoá bản ghi?',
      content: `Xoá "${labelOf(row)}". Bản ghi đang được dùng ở nơi khác sẽ không xoá được, khi đó hãy chuyển sang Ngưng.`,
      okText: 'Xoá', cancelText: 'Huỷ', okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await remove.mutateAsync(String(row[meta.key]))
          message.success('Đã xoá')
        } catch (e) {
          message.error((e as Error).message)
        }
      },
    })

  const exportCsv = () => {
    const header = meta.fields.map((f) => f.column)
    downloadCsv(`${meta.name}.csv`, header, (rows.data ?? []).map((r) => meta.fields.map((f) => {
      const v = r[f.column]
      if (f.type === 'Lookup' && v !== null && v !== undefined) return maps.get(f.lookup!)?.find((l) => l.value === String(v))?.code ?? v
      return v
    })))
  }

  const columns: ColumnsType<CatalogRow> = [
    ...meta.fields.filter((f) => f.inList).map((f) => ({ title: f.label, dataIndex: f.column, key: f.column, ellipsis: true, render: (v: unknown) => cell(f, v, maps) })),
    ...(readOnly ? [] : [{
      title: '', key: 'act', width: rowExtra ? 150 : 90, fixed: 'right' as const,
      render: (_: unknown, r: CatalogRow) => (
        <Space size={0}>
          {rowExtra?.(r, meta)}
          <Button type="text" icon={<EditOutlined />} title="Sửa" onClick={() => setEditing({ open: true, row: r })} />
          <Button type="text" danger icon={<DeleteOutlined />} title="Xoá" onClick={() => confirmDelete(r)} />
        </Space>
      ),
    }]),
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>{meta.title}</Typography.Title>
      <Card size="small">
        <Form
          form={form}
          layout="inline"
          initialValues={{ status: 'all' }}
          style={{ rowGap: 8 }}
          onFinish={(v) => {
            const filters: Record<string, string> = {}
            for (const f of lookupFilters) if (v[f.column]) filters[f.column] = v[f.column]!
            setFilter({ keyword: v.keyword?.trim() || undefined, active: v.status === 'active' ? true : v.status === 'inactive' ? false : undefined, filters })
          }}
        >
          <Form.Item name="keyword" label="Từ khoá"><Input allowClear placeholder="Mã, tên..." style={{ width: 240 }} /></Form.Item>
          {lookupFilters.map((f) => <LookupFilter key={f.column} field={f} />)}
          {meta.hasStatus && (
            <Form.Item name="status" label="Trạng thái">
              <Select style={{ width: 140 }} options={[{ value: 'all', label: 'Tất cả' }, { value: 'active', label: 'Đang dùng' }, { value: 'inactive', label: 'Ngưng' }]} />
            </Form.Item>
          )}
          <Form.Item>
            <Space wrap>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button>
              <Button icon={<ReloadOutlined />} onClick={() => rows.refetch()}>Tải lại</Button>
              {!readOnly && <Button type="primary" ghost icon={<PlusOutlined />} onClick={() => setEditing({ open: true, row: null })}>Thêm mới</Button>}
              {!readOnly && (
                <ImportButton
                  onRows={(data, header) =>
                    importer.mutateAsync(data.map((r) => Object.fromEntries(meta.fields.filter((f) => header.includes(f.column)).map((f) => [f.column, r[header.indexOf(f.column)] ?? '']))))
                  }
                />
              )}
              <Button icon={<DownloadOutlined />} onClick={exportCsv}>Export</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
      {rows.isError && <Alert type="error" showIcon title={(rows.error as Error).message} />}
      <Table<CatalogRow>
        rowKey={(r) => String(r[meta.key])}
        size="small"
        bordered
        loading={rows.isFetching}
        dataSource={rows.data ?? []}
        columns={columns}
        scroll={{ x: Math.max(700, columns.length * 150) }}
        pagination={{ pageSize: 20, showTotal: (t) => `${t} dòng` }}
        onRow={(r) => ({ onDoubleClick: () => !readOnly && setEditing({ open: true, row: r }) })}
      />
      {!readOnly && <CatalogFormModal open={editing.open} meta={meta} row={editing.row} onClose={() => setEditing({ open: false, row: null })} />}
    </Space>
  )
}
