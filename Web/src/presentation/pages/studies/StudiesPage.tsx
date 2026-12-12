import { useState } from 'react'
import { openViewer } from '@/presentation/openViewer'
import { Alert, message, Button, Card, DatePicker, Form, Input, Select, Space, Table, Tag, Tooltip, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { PictureOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import type { Study, StudyFilter } from '@/domain/entities'
import { useStudies } from '@/presentation/hooks/useStudies'

const MODALITIES = ['DX', 'CR', 'CT', 'MR', 'US', 'XA', 'MG', 'ES'].map((m) => ({ value: m, label: m }))

interface FormValues {
  range: [Dayjs, Dayjs]
  patientId?: string
  patientName?: string
  accessionNumber?: string
  modalities?: string[]
}

/** Khoảng ngày chọn nhanh; tuần tính từ thứ Hai. */
const startOfWeek = (d: Dayjs) => d.subtract((d.day() + 6) % 7, 'day').startOf('day')
const OTHER_RANGES: Record<string, () => [Dayjs, Dayjs]> = {
  thisWeek: () => [startOfWeek(dayjs()), dayjs().endOf('day')],
  lastWeek: () => [startOfWeek(dayjs()).subtract(7, 'day'), startOfWeek(dayjs()).subtract(1, 'day').endOf('day')],
  thisMonth: () => [dayjs().startOf('month'), dayjs().endOf('day')],
  lastMonth: () => [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')],
}
const OTHER_OPTIONS = [
  { value: 'thisWeek', label: 'Tuần này' },
  { value: 'lastWeek', label: 'Tuần trước' },
  { value: 'thisMonth', label: 'Tháng này' },
  { value: 'lastMonth', label: 'Tháng trước' },
]

// Mặc định từ ngày = đến ngày = hôm nay
const defaultFilter = (): StudyFilter => ({
  fromDate: dayjs().startOf('day').toDate(),
  toDate: dayjs().endOf('day').toDate(),
})

/** Mở ca chụp trong viewer (dùng cho nút trên dòng và double click). */
const openStudy = (s: Study) => {
  if (s.studyId == null) return
  if (!openViewer(s.studyId)) void message.error('Không mở được cửa sổ viewer (trình duyệt chặn pop-up?)')
}

const columns: ColumnsType<Study> = [
  {
    title: '',
    width: 56,
    fixed: 'left',
    align: 'center',
    render: (_, s) => (
      <Tooltip title="Mở viewer">
        <Button type="text" icon={<PictureOutlined />} disabled={s.studyId == null} onClick={(e) => { e.stopPropagation(); openStudy(s) }} />
      </Tooltip>
    ),
  },
  { title: 'Ngày chụp', dataIndex: 'studyDate', width: 110 },
  { title: 'Mã ca chụp', dataIndex: 'accessionNumber', width: 120 },
  { title: 'Mã BN', dataIndex: 'patientId', width: 120 },
  { title: 'Họ tên', dataIndex: 'patientName', width: 220 },
  { title: 'Giới', dataIndex: 'gender', width: 70 },
  { title: 'Tuổi', dataIndex: 'age', width: 70 },
  { title: 'Loại', dataIndex: 'modality', width: 80, render: (m: string) => (m ? <Tag>{m}</Tag> : null) },
  { title: 'Mô tả', dataIndex: 'description', ellipsis: true },
  { title: 'Máy', dataIndex: 'machine', width: 110 },
  {
    title: 'Trạng thái',
    width: 170,
    render: (_, s) => (
      <Space size={4}>
        <Tag color={s.viewed ? 'green' : 'default'}>{s.viewed ? 'Đã xem' : 'Chưa xem'}</Tag>
        {s.hasDiagnostic && <Tag color="blue">Có kết luận</Tag>}
      </Space>
    ),
  },
]

/** Màn hình quản lý ca chụp: lọc rồi gọi Web_GetStudyList (qua API /studies). */
export const StudiesPage = () => {
  const [form] = Form.useForm<FormValues>()
  const [filter, setFilter] = useState<StudyFilter>(defaultFilter)
  const { data, isFetching, error, refetch } = useStudies(filter)

  const search = (v: FormValues) =>
    setFilter({
      fromDate: v.range[0].startOf('day').toDate(),
      toDate: v.range[1].endOf('day').toDate(),
      patientId: v.patientId?.trim(),
      patientName: v.patientName?.trim(),
      accessionNumber: v.accessionNumber?.trim(),
      modalities: v.modalities,
    })

  const applyRange = (range: [Dayjs, Dayjs]) => {
    form.setFieldValue('range', range)
    form.submit()
  }

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>
        Quản lý ca chụp
      </Typography.Title>

      <Card size="small">
        <Form<FormValues>
          form={form}
          layout="inline"
          initialValues={{ range: [dayjs(filter.fromDate), dayjs(filter.toDate)] }}
          onFinish={search}
          style={{ rowGap: 12 }}
        >
          <Form.Item name="range" label="Ngày chụp" rules={[{ required: true }]}>
            <DatePicker.RangePicker format="DD/MM/YYYY" allowClear={false} />
          </Form.Item>
          <Form.Item>
            <Space.Compact>
              <Button onClick={() => applyRange([dayjs().startOf('day'), dayjs().endOf('day')])}>Hôm nay</Button>
              <Button onClick={() => applyRange([dayjs().subtract(1, 'day').startOf('day'), dayjs().subtract(1, 'day').endOf('day')])}>
                Hôm qua
              </Button>
              <Select
                placeholder="Ngày khác"
                value={null}
                options={OTHER_OPTIONS}
                style={{ width: 120 }}
                onChange={(k: string) => applyRange(OTHER_RANGES[k]())}
              />
            </Space.Compact>
          </Form.Item>
          <Form.Item name="patientId" label="Mã BN (PID)">
            <Input allowClear style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="patientName" label="Họ tên BN">
            <Input allowClear style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="accessionNumber" label="Mã ca chụp">
            <Input allowClear style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="modalities" label="Loại thiết bị">
            <Select mode="multiple" allowClear maxTagCount="responsive" options={MODALITIES} style={{ minWidth: 170 }} placeholder="Tất cả" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />} loading={isFetching}>
                Tìm
              </Button>
              <Button icon={<ReloadOutlined />} onClick={() => void refetch()} loading={isFetching}>
                Tải lại
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      {error && <Alert type="error" showIcon title={error.message} />}

      <Table<Study>
        size="small"
        rowKey={(s) => `${s.studyId}-${s.accessionNumber}`}
        columns={columns}
        dataSource={data ?? []}
        loading={isFetching}
        scroll={{ x: 1160 }}
        pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `${t} ca chụp` }}
        onRow={(s) => ({
          onDoubleClick: () => openStudy(s),
          style: { cursor: 'pointer' },
        })}
        locale={{ emptyText: 'Không có ca chụp trong khoảng đã chọn' }}
      />
    </Space>
  )
}
