import { useState } from 'react'
import { Alert, App, Button, Card, Form, Input, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import type { Device, DeviceFilter } from '@/domain/entities'
import { useDeleteDevice, useDevices, useModalities } from '@/presentation/hooks/useDevices'
import { DeviceFormModal } from './DeviceFormModal'

interface FormValues {
  keyword?: string
  modality?: string
  status?: 'all' | 'active' | 'inactive'
}

const toFilter = (v: FormValues): DeviceFilter => ({
  keyword: v.keyword?.trim() || undefined,
  modality: v.modality || undefined,
  active: v.status === 'active' ? true : v.status === 'inactive' ? false : undefined,
})

export const DevicesPage = () => {
  const { modal, message } = App.useApp()
  const [form] = Form.useForm<FormValues>()
  const [filter, setFilter] = useState<DeviceFilter>({})
  const [editing, setEditing] = useState<{ open: boolean; device: Device | null }>({ open: false, device: null })
  const devices = useDevices(filter)
  const modalities = useModalities()
  const remove = useDeleteDevice()

  const confirmDelete = (d: Device) =>
    modal.confirm({
      title: 'Xoá thiết bị?',
      content: `Xoá "${d.name}" (${d.code}). Thiết bị đã có ca chụp hoặc worklist sẽ không xoá được, khi đó hãy chuyển sang Ngưng sử dụng.`,
      okText: 'Xoá',
      cancelText: 'Huỷ',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await remove.mutateAsync(d.id)
          message.success('Đã xoá thiết bị')
        } catch (e) {
          message.error((e as Error).message)
        }
      },
    })

  const columns: ColumnsType<Device> = [
    { title: 'Mã', dataIndex: 'code', width: 170 },
    { title: 'Tên thiết bị', dataIndex: 'name', ellipsis: true },
    { title: 'Loại', dataIndex: 'modalityCode', width: 80, render: (m: string, d) => <Tag title={d.modalityName}>{m}</Tag> },
    { title: 'AE Title', dataIndex: 'aeTitle', width: 130 },
    { title: 'Hãng', dataIndex: 'manufacturer', width: 130, ellipsis: true },
    { title: 'Model', dataIndex: 'modelName', width: 160, ellipsis: true },
    {
      title: 'Kết nối',
      width: 190,
      render: (_, d) => (
        <Space size={4} wrap>
          {d.hasWorklist && <Tag color="blue">Worklist</Tag>}
          {d.hasMpps && <Tag color="geekblue">MPPS</Tag>}
          {d.allowStore && d.aeTitle && <Tag color="cyan">Nhận ảnh</Tag>}
        </Space>
      ),
    },
    { title: 'Trạng thái', dataIndex: 'active', width: 110, render: (a: boolean) => <Tag color={a ? 'green' : 'default'}>{a ? 'Đang dùng' : 'Ngưng'}</Tag> },
    {
      title: '',
      width: 90,
      fixed: 'right',
      render: (_, d) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} title="Sửa" onClick={() => setEditing({ open: true, device: d })} />
          <Button type="text" danger icon={<DeleteOutlined />} title="Xoá" onClick={() => confirmDelete(d)} />
        </Space>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>
        Danh mục thiết bị
      </Typography.Title>
      <Card size="small">
        <Form form={form} layout="inline" initialValues={{ status: 'all' }} onFinish={(v) => setFilter(toFilter(v))} style={{ rowGap: 8 }}>
          <Form.Item name="keyword" label="Từ khoá">
            <Input allowClear placeholder="Mã, tên, AE Title, hãng, model" style={{ width: 280 }} />
          </Form.Item>
          <Form.Item name="modality" label="Loại">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Tất cả"
              style={{ width: 200 }}
              options={(modalities.data ?? []).map((m) => ({ value: m.code, label: `${m.code} - ${m.name}` }))}
            />
          </Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select
              style={{ width: 150 }}
              options={[
                { value: 'all', label: 'Tất cả' },
                { value: 'active', label: 'Đang dùng' },
                { value: 'inactive', label: 'Ngưng' },
              ]}
            />
          </Form.Item>
          <Form.Item>
            <Space wrap>
            <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
              Tìm kiếm
            </Button>
            <Button icon={<ReloadOutlined />} onClick={() => devices.refetch()}>
              Tải lại
            </Button>
            <Button type="primary" ghost icon={<PlusOutlined />} onClick={() => setEditing({ open: true, device: null })}>
              Thêm thiết bị
            </Button>
          </Space>
          </Form.Item>
        </Form>
      </Card>
      {devices.isError && <Alert type="error" showIcon message={(devices.error as Error).message} />}
      <Table<Device>
        rowKey="id"
        size="small"
        bordered
        loading={devices.isFetching}
        dataSource={devices.data ?? []}
        columns={columns}
        scroll={{ x: 1200 }}
        pagination={{ pageSize: 20, showTotal: (t) => `${t} thiết bị` }}
        onRow={(d) => ({ onDoubleClick: () => setEditing({ open: true, device: d }) })}
      />
      <DeviceFormModal open={editing.open} device={editing.device} modalities={modalities.data ?? []} onClose={() => setEditing({ open: false, device: null })} />
    </Space>
  )
}
