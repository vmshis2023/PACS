import { useEffect, useState } from 'react'
import { Alert, App, Button, Card, DatePicker, Form, Input, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { PlusOutlined, ReloadOutlined, SearchOutlined, StopOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { useLocation, useNavigate } from 'react-router-dom'
import { ORDER_STATUS, WORKLIST_STATUS, type Order, type OrderFilter, type Patient } from '@/domain/entities'
import { useCan } from '@/presentation/providers/AuthContext'
import { useCancelOrder, useOrders } from '@/presentation/hooks/useAdmin'
import { OrderCreateModal } from './OrderCreateModal'

const PRIORITY = ['Thường', 'Khẩn', 'Cấp cứu']
const PRIORITY_COLOR = ['default', 'orange', 'red']
const STATUS_COLOR: Record<number, string> = { 1: 'blue', 2: 'cyan', 3: 'gold', 4: 'green', 5: 'purple', 6: 'green', 7: 'green', 9: 'default' }

interface FormValues { range: [Dayjs, Dayjs]; keyword?: string; status?: number }

export const OrdersPage = () => {
  const { modal, message } = App.useApp()
  const navigate = useNavigate()
  const can = useCan()
  const location = useLocation()
  const [form] = Form.useForm<FormValues>()
  const [filter, setFilter] = useState<OrderFilter>({ from: dayjs().format('YYYY-MM-DD'), to: dayjs().format('YYYY-MM-DD') })
  const [creating, setCreating] = useState<{ open: boolean; patient: Patient | null }>({ open: false, patient: null })
  const orders = useOrders(filter)
  const cancel = useCancelOrder()

  // Mở sẵn form tạo chỉ định khi chuyển từ trang Người bệnh sang
  useEffect(() => {
    const p = (location.state as { patient?: Patient } | null)?.patient
    if (p) {
      setCreating({ open: true, patient: p })
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location, navigate])

  const columns: ColumnsType<Order> = [
    { title: 'Số tiếp nhận', dataIndex: 'accessionNumber', width: 140 },
    { title: 'Mã NB', dataIndex: 'patientId', width: 120 },
    { title: 'Người bệnh', dataIndex: 'patientName', ellipsis: true, width: 190 },
    { title: 'Dịch vụ', dataIndex: 'serviceName', ellipsis: true },
    { title: 'Loại', dataIndex: 'modalityCode', width: 70 },
    { title: 'Ưu tiên', dataIndex: 'priority', width: 90, render: (p: number) => <Tag color={PRIORITY_COLOR[p]}>{PRIORITY[p]}</Tag> },
    { title: 'Giờ hẹn', dataIndex: 'scheduledAt', width: 140, render: (v: string | null) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '') },
    { title: 'Máy chụp', dataIndex: 'deviceName', width: 150, ellipsis: true },
    { title: 'Trạng thái', dataIndex: 'status', width: 130, render: (s: number) => <Tag color={STATUS_COLOR[s]}>{ORDER_STATUS[s] ?? s}</Tag> },
    { title: 'Worklist', dataIndex: 'worklistStatus', width: 120, render: (s: number | null) => (s ? WORKLIST_STATUS[s] : '') },
    {
      title: '', width: 60, fixed: 'right',
      render: (_, o) =>
        o.status <= 2 && can('CHIDINH.HUY') ? (
          <Button type="text" danger icon={<StopOutlined />} title="Huỷ chỉ định"
            onClick={() => modal.confirm({
              title: 'Huỷ chỉ định?', content: `${o.serviceName} - ${o.patientName} (${o.accessionNumber}). Dòng worklist cũng bị huỷ nên máy chụp không còn thấy.`, okText: 'Huỷ chỉ định', cancelText: 'Không', okButtonProps: { danger: true },
              onOk: async () => { try { await cancel.mutateAsync(o.id); message.success('Đã huỷ chỉ định') } catch (e) { message.error((e as Error).message) } },
            })} />
        ) : null,
    },
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>Chỉ định và worklist</Typography.Title>
      <Card size="small">
        <Form form={form} layout="inline" style={{ rowGap: 8 }} initialValues={{ range: [dayjs(), dayjs()] }}
          onFinish={(v) => setFilter({ from: v.range?.[0]?.format('YYYY-MM-DD'), to: v.range?.[1]?.format('YYYY-MM-DD'), keyword: v.keyword?.trim() || undefined, status: v.status })}>
          <Form.Item name="range" label="Ngày chỉ định"><DatePicker.RangePicker format="DD/MM/YYYY" allowClear={false} /></Form.Item>
          <Form.Item name="keyword" label="Từ khoá"><Input allowClear placeholder="Số tiếp nhận, mã NB, họ tên, dịch vụ" style={{ width: 280, maxWidth: '100%' }} /></Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select allowClear placeholder="Tất cả" style={{ width: 160 }} options={Object.entries(ORDER_STATUS).map(([k, v]) => ({ value: Number(k), label: v }))} />
          </Form.Item>
          <Form.Item>
            <Space wrap>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button>
              <Button icon={<ReloadOutlined />} onClick={() => orders.refetch()}>Tải lại</Button>
              {can('CHIDINH.TAO') && <Button type="primary" ghost icon={<PlusOutlined />} onClick={() => setCreating({ open: true, patient: null })}>Tạo chỉ định</Button>}
            </Space>
          </Form.Item>
        </Form>
      </Card>
      {orders.isError && <Alert type="error" showIcon title={(orders.error as Error).message} />}
      <Table<Order> rowKey="id" size="small" bordered loading={orders.isFetching} dataSource={orders.data ?? []} columns={columns} scroll={{ x: 1300 }}
        pagination={{ pageSize: 20, showTotal: (t) => `${t} chỉ định` }} />
      <OrderCreateModal open={creating.open} patient={creating.patient} onClose={() => setCreating({ open: false, patient: null })} />
    </Space>
  )
}
