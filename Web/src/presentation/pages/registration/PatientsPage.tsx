import { useState } from 'react'
import { Alert, App, Button, Card, Form, Input, Space, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DeleteOutlined, EditOutlined, FileAddOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import type { Patient } from '@/domain/entities'
import { useCan } from '@/presentation/providers/AuthContext'
import { useDeletePatient, usePatients } from '@/presentation/hooks/useAdmin'
import { PatientFormModal } from './PatientFormModal'

const SEX = { M: 'Nam', F: 'Nữ', O: 'Khác' } as const
const fmtDate = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '')

export const PatientsPage = () => {
  const { modal, message } = App.useApp()
  const navigate = useNavigate()
  const can = useCan()
  const [keyword, setKeyword] = useState<string>()
  const [editing, setEditing] = useState<{ open: boolean; patient: Patient | null }>({ open: false, patient: null })
  const patients = usePatients(keyword)
  const remove = useDeletePatient()

  const columns: ColumnsType<Patient> = [
    { title: 'Mã NB', dataIndex: 'patientId', width: 130 },
    { title: 'Họ tên', dataIndex: 'fullName', ellipsis: true },
    { title: 'Giới', dataIndex: 'sex', width: 70, render: (s: Patient['sex']) => SEX[s] },
    { title: 'Ngày sinh', width: 110, render: (_, p) => fmtDate(p.birthDate) || p.birthYear },
    { title: 'Điện thoại', dataIndex: 'phone', width: 120 },
    { title: 'CCCD', dataIndex: 'cccd', width: 130 },
    { title: 'BHYT', dataIndex: 'bhyt', width: 150 },
    { title: 'Địa chỉ', dataIndex: 'address', ellipsis: true },
    {
      title: '', width: 130, fixed: 'right',
      render: (_, p) => (
        <Space size={0}>
          {can('CHIDINH.TAO') && <Button type="text" icon={<FileAddOutlined />} title="Tạo chỉ định" onClick={() => navigate('/tiep-don/chi-dinh', { state: { patient: p } })} />}
          {can('BENHNHAN.SUA') && <Button type="text" icon={<EditOutlined />} title="Sửa" onClick={() => setEditing({ open: true, patient: p })} />}
          {can('BENHNHAN.SUA') && <Button type="text" danger icon={<DeleteOutlined />} title="Xoá"
            onClick={() => modal.confirm({
              title: 'Xoá người bệnh?', content: `Xoá "${p.fullName}" (${p.patientId}). Người bệnh đã có chỉ định sẽ không xoá được.`, okText: 'Xoá', cancelText: 'Huỷ', okButtonProps: { danger: true },
              onOk: async () => { try { await remove.mutateAsync(p.id); message.success('Đã xoá người bệnh') } catch (e) { message.error((e as Error).message) } },
            })} />}
        </Space>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>Người bệnh</Typography.Title>
      <Card size="small">
        <Form layout="inline" style={{ rowGap: 8 }} onFinish={(v: { keyword?: string }) => setKeyword(v.keyword?.trim() || undefined)}>
          <Form.Item name="keyword" label="Từ khoá"><Input allowClear placeholder="Mã NB, họ tên (có/không dấu), điện thoại, CCCD, BHYT" style={{ width: 360, maxWidth: '100%' }} /></Form.Item>
          <Form.Item>
            <Space wrap>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button>
              <Button icon={<ReloadOutlined />} onClick={() => patients.refetch()}>Tải lại</Button>
              {can('BENHNHAN.SUA') && <Button type="primary" ghost icon={<PlusOutlined />} onClick={() => setEditing({ open: true, patient: null })}>Thêm người bệnh</Button>}
            </Space>
          </Form.Item>
        </Form>
      </Card>
      {patients.isError && <Alert type="error" showIcon title={(patients.error as Error).message} />}
      <Table<Patient> rowKey="id" size="small" bordered loading={patients.isFetching} dataSource={patients.data ?? []} columns={columns} scroll={{ x: 1000 }}
        pagination={{ pageSize: 20, showTotal: (t) => `${t} người bệnh (tối đa 100 kết quả mới nhất)` }} onRow={(p) => ({ onDoubleClick: () => setEditing({ open: true, patient: p }) })} />
      <PatientFormModal open={editing.open} patient={editing.patient} onClose={() => setEditing({ open: false, patient: null })} />
    </Space>
  )
}
