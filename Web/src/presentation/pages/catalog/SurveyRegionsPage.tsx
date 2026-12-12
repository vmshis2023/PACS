import { useMemo, useState } from 'react'
import { Alert, App, Button, Card, Col, Form, Input, Row, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DeleteOutlined, DownloadOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import type { SurveyRegion, SurveyRegionFilter, SurveyRegionImportRow } from '@/domain/entities'
import { useDeleteSurveyRegion, useImportSurveyRegions, usePrintTemplates, useServiceGroups, useSurveyRegions } from '@/presentation/hooks/useSurvey'
import { downloadCsv } from '@/presentation/utils/csv'
import { ImportButton } from './ImportButton'
import { SurveyRegionFormModal } from './SurveyRegionFormModal'

const HEADER = ['Mã vùng KS', 'Tên vùng KS', 'Mã loại dịch vụ', 'Kích thước ảnh', 'Kỹ thuật', 'Mô tả (HTML)', 'Kết luận', 'Đề nghị', 'Nhập liên tục', 'Hiện KL/ĐN', 'STT', 'Hiệu lực', 'Mã mẫu in (cách nhau ;)']
const flag = (v: string | undefined, def: boolean) => (v === undefined || v.trim() === '' ? def : v.trim() !== '0')

export const SurveyRegionsPage = () => {
  const { modal, message } = App.useApp()
  const [form] = Form.useForm<{ keyword?: string; group?: number; status?: string }>()
  const [filter, setFilter] = useState<SurveyRegionFilter>({})
  const [selected, setSelected] = useState<SurveyRegion | null>(null)
  const [editing, setEditing] = useState<{ open: boolean; region: SurveyRegion | null }>({ open: false, region: null })
  const regions = useSurveyRegions(filter)
  const groups = useServiceGroups()
  const templates = usePrintTemplates({})
  const remove = useDeleteSurveyRegion()
  const importer = useImportSurveyRegions()
  const tpl = useMemo(() => new Map((templates.data ?? []).map((t) => [t.id, t])), [templates.data])
  const current = regions.data?.find((r) => r.id === selected?.id) ?? null

  const confirmDelete = (r: SurveyRegion) =>
    modal.confirm({
      title: 'Xoá vùng khảo sát?', content: `Xoá "${r.name}" (${r.code}). Vùng đã được kết quả sử dụng sẽ không xoá được, khi đó hãy chuyển sang Ngưng.`, okText: 'Xoá', cancelText: 'Huỷ', okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await remove.mutateAsync(r.id)
          if (selected?.id === r.id) setSelected(null)
          message.success('Đã xoá vùng khảo sát')
        } catch (e) {
          message.error((e as Error).message)
        }
      },
    })

  const exportCsv = () => {
    const groupCode = new Map((groups.data ?? []).map((g) => [g.id, g.code]))
    downloadCsv('vung-khao-sat.csv', HEADER, (regions.data ?? []).map((r) => [
      r.code, r.name, r.serviceGroupId ? groupCode.get(r.serviceGroupId) ?? '' : '', r.imageSize, r.technique, r.description, r.conclusion, r.recommendation,
      r.allowContinuous ? 1 : 0, r.showConclusion ? 1 : 0, r.order, r.active ? 1 : 0,
      [...r.templates].sort((a, b) => Number(b.isDefault) - Number(a.isDefault)).map((t) => tpl.get(t.printTemplateId)?.code ?? '').filter(Boolean).join(';'),
    ]))
  }

  const toImportRow = (r: string[]): SurveyRegionImportRow => ({
    code: r[0] ?? '', name: r[1] ?? '', serviceGroupCode: r[2] ?? '', imageSize: r[3] ?? '', technique: r[4] ?? '', description: r[5] ?? '', conclusion: r[6] ?? '', recommendation: r[7] ?? '',
    allowContinuous: flag(r[8], false), showConclusion: flag(r[9], true), order: Number(r[10]) || 0, active: flag(r[11], true), templateCodes: r[12] ?? '',
  })

  const columns: ColumnsType<SurveyRegion> = [
    { title: 'Mã', dataIndex: 'code', width: 130 },
    { title: 'Mã HIS', dataIndex: 'hisCode', width: 110 },
    { title: 'Tên vùng KS', dataIndex: 'name', ellipsis: true },
    { title: 'Loại dịch vụ', dataIndex: 'serviceGroupName', width: 130, ellipsis: true },
    { title: 'Trạng thái', dataIndex: 'active', width: 100, render: (a: boolean) => <Tag color={a ? 'green' : 'default'}>{a ? 'Hiệu lực' : 'Ngưng'}</Tag> },
    {
      title: '', width: 90,
      render: (_, r) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} title="Sửa" onClick={() => setEditing({ open: true, region: r })} />
          <Button type="text" danger icon={<DeleteOutlined />} title="Xoá" onClick={() => confirmDelete(r)} />
        </Space>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>Quản lý vùng khảo sát</Typography.Title>
      <Card size="small">
        <Form form={form} layout="inline" initialValues={{ status: 'all' }} style={{ rowGap: 8 }}
          onFinish={(v) => setFilter({ keyword: v.keyword?.trim() || undefined, serviceGroupId: v.group, active: v.status === 'active' ? true : v.status === 'inactive' ? false : undefined })}>
          <Form.Item name="keyword" label="Từ khoá"><Input allowClear placeholder="Mã, tên, nội dung mô tả, kết luận" style={{ width: 260 }} /></Form.Item>
          <Form.Item name="group" label="Loại dịch vụ">
            <Select allowClear showSearch optionFilterProp="label" placeholder="Tất cả" style={{ width: 200 }} options={(groups.data ?? []).map((g) => ({ value: g.id, label: g.name }))} />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select style={{ width: 130 }} options={[{ value: 'all', label: 'Tất cả' }, { value: 'active', label: 'Hiệu lực' }, { value: 'inactive', label: 'Ngưng' }]} />
          </Form.Item>
          <Form.Item>
            <Space wrap>
            <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button>
            <Button icon={<ReloadOutlined />} onClick={() => regions.refetch()}>Tải lại</Button>
            <Button type="primary" ghost icon={<PlusOutlined />} onClick={() => setEditing({ open: true, region: null })}>Thêm mới</Button>
            <ImportButton onRows={(rows) => importer.mutateAsync(rows.map(toImportRow))} />
            <Button icon={<DownloadOutlined />} onClick={exportCsv}>Export</Button>
          </Space>
          </Form.Item>
        </Form>
      </Card>
      {regions.isError && <Alert type="error" showIcon title={(regions.error as Error).message} />}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <Table<SurveyRegion> rowKey="id" size="small" bordered loading={regions.isFetching} dataSource={regions.data ?? []} columns={columns}
            scroll={{ x: 520 }} pagination={{ pageSize: 20, showTotal: (t) => `${t} vùng khảo sát` }}
            rowClassName={(r) => (r.id === current?.id ? 'ant-table-row-selected' : '')}
            onRow={(r) => ({ onClick: () => setSelected(r), onDoubleClick: () => setEditing({ open: true, region: r }) })} />
        </Col>
        <Col xs={24} lg={9} style={{ marginTop: 0 }}>
          <Card size="small" title={current ? `Mẫu trả kết quả của ${current.code}` : 'Mẫu trả kết quả'}>
            {!current ? (
              <Typography.Text type="secondary">Chọn một vùng khảo sát để xem các mẫu đã gắn. Gắn mẫu bằng nút Sửa.</Typography.Text>
            ) : (
              <Table size="small" rowKey="printTemplateId" pagination={false} scroll={{ x: 420 }} dataSource={current.templates} locale={{ emptyText: 'Chưa gắn mẫu nào' }}
                columns={[
                  { title: 'Mã mẫu', render: (_, t) => tpl.get(t.printTemplateId)?.code, ellipsis: true },
                  { title: 'Tên mẫu', render: (_, t) => tpl.get(t.printTemplateId)?.name, ellipsis: true },
                  { title: 'Kích thước', render: (_, t) => tpl.get(t.printTemplateId)?.extraInfo },
                  { title: '', width: 80, render: (_, t) => (t.isDefault ? <Tag color="blue">Mặc định</Tag> : null) },
                ]} />
            )}
          </Card>
        </Col>
      </Row>
      <SurveyRegionFormModal open={editing.open} region={editing.region} groups={groups.data ?? []} templates={templates.data ?? []} onClose={() => setEditing({ open: false, region: null })} />
    </Space>
  )
}
