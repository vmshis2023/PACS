import { useEffect, useState } from 'react'
import { App, Button, Card, Col, DatePicker, Form, Input, Modal, Row, Select, Space } from 'antd'
import { DeleteOutlined, PlusOutlined, UserAddOutlined } from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import type { Patient } from '@/domain/entities'
import { useCreateOrders, useLookups, usePatients } from '@/presentation/hooks/useAdmin'
import { PatientFormModal } from './PatientFormModal'

interface LineValues {
  serviceId?: number
  priority: number
  deviceId?: number
  scheduledAt: Dayjs | null
  orderingDepartmentId?: number
  performingDepartmentId?: number
  orderingDoctorName?: string
  clinicalInfo?: string
}
interface FormValues { patientId?: number; lines: LineValues[] }

const newLine = (): LineValues => ({ priority: 0, scheduledAt: dayjs() })
const PRIORITIES = [{ value: 0, label: 'Thường' }, { value: 1, label: 'Khẩn' }, { value: 2, label: 'Cấp cứu' }]

const useOpts = (name: string, activeOnly = true) => {
  const q = useLookups(name)
  return (q.data ?? []).filter((l) => !activeOnly || l.active).map((l) => ({ value: Number(l.value), label: l.code ? `${l.code} - ${l.label}` : l.label }))
}

interface Props {
  open: boolean
  /** Người bệnh chọn sẵn (từ trang Người bệnh) */
  patient?: Patient | null
  onClose: () => void
}

/** Tạo chỉ định cho một người bệnh: mỗi dịch vụ sinh một chỉ định và một dòng worklist để máy chụp lấy về. */
export const OrderCreateModal = ({ open, patient, onClose }: Props) => {
  const [form] = Form.useForm<FormValues>()
  const { message, modal } = App.useApp()
  const create = useCreateOrders()
  const [search, setSearch] = useState<string>()
  const [newPatient, setNewPatient] = useState(false)
  const found = usePatients(search, open && !!search && search.length >= 2)
  const services = useOpts('dich-vu')
  const devices = useOpts('thiet-bi')
  const depts = useOpts('khoa-phong')
  const [known, setKnown] = useState<Patient[]>([])

  useEffect(() => {
    if (!open) return
    form.setFieldsValue({ patientId: patient?.id, lines: [newLine()] })
    setKnown(patient ? [patient] : [])
  }, [open, patient, form])

  const patientOptions = [...new Map([...known, ...(found.data ?? [])].map((p) => [p.id, p])).values()]

  const submit = async () => {
    const v = await form.validateFields()
    try {
      const res = await create.mutateAsync({
        patientId: v.patientId!,
        lines: v.lines.map((l) => ({
          serviceId: l.serviceId ?? null, priority: l.priority, clinicalInfo: l.clinicalInfo ?? '', orderingDepartmentId: l.orderingDepartmentId ?? null,
          performingDepartmentId: l.performingDepartmentId ?? null, orderingDoctorName: l.orderingDoctorName ?? '', deviceId: l.deviceId ?? null,
          scheduledAt: l.scheduledAt ? l.scheduledAt.format('YYYY-MM-DDTHH:mm:ss') : null, note: '',
        })),
      })
      onClose()
      modal.success({ title: 'Đã tạo chỉ định và đẩy worklist', content: `Số tiếp nhận: ${res.map((r) => r.accessionNumber).join(', ')}` })
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Modal open={open} title="Tạo chỉ định" onCancel={onClose} destroyOnHidden width="min(980px, calc(100vw - 16px))" style={{ top: 24 }} okText="Tạo chỉ định" cancelText="Thoát" confirmLoading={create.isPending} onOk={submit}>
      <Form form={form} layout="vertical">
        <Form.Item label="Người bệnh" required>
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item name="patientId" noStyle rules={[{ required: true, message: 'Chọn người bệnh' }]}>
              <Select
                showSearch
                filterOption={false}
                placeholder="Gõ mã, họ tên, điện thoại, CCCD hoặc BHYT (từ 2 ký tự)"
                onSearch={(v) => setSearch(v.trim() || undefined)}
                loading={found.isFetching}
                notFoundContent={search ? 'Không thấy. Bấm nút bên cạnh để thêm người bệnh mới.' : 'Nhập từ khoá để tìm'}
                options={patientOptions.map((p) => ({ value: p.id, label: `${p.patientId} - ${p.fullName} (${p.birthDate?.split('-').reverse().join('/') ?? p.birthYear ?? ''})` }))}
              />
            </Form.Item>
            <Button icon={<UserAddOutlined />} onClick={() => setNewPatient(true)}>Người bệnh mới</Button>
          </Space.Compact>
        </Form.Item>
        <Form.List name="lines">
          {(fields, { add, remove }) => (
            <Space orientation="vertical" size={12} style={{ width: '100%' }}>
              {fields.map((f, i) => (
                <Card key={f.key} size="small" title={`Dịch vụ ${i + 1}`} extra={fields.length > 1 && <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} />}>
                  <Row gutter={12}>
                    <Col xs={24} md={12}><Form.Item name={[f.name, 'serviceId']} label="Dịch vụ" rules={[{ required: true, message: 'Chọn dịch vụ' }]}><Select showSearch optionFilterProp="label" options={services} /></Form.Item></Col>
                    <Col xs={12} md={4}><Form.Item name={[f.name, 'priority']} label="Ưu tiên"><Select options={PRIORITIES} /></Form.Item></Col>
                    <Col xs={12} md={8}><Form.Item name={[f.name, 'scheduledAt']} label="Giờ hẹn chụp"><DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} /></Form.Item></Col>
                    <Col xs={24} md={8}><Form.Item name={[f.name, 'deviceId']} label="Máy chụp (để trống: máy nào cùng loại cũng lấy được)"><Select allowClear showSearch optionFilterProp="label" options={devices} /></Form.Item></Col>
                    <Col xs={24} md={8}><Form.Item name={[f.name, 'orderingDepartmentId']} label="Khoa chỉ định"><Select allowClear showSearch optionFilterProp="label" options={depts} /></Form.Item></Col>
                    <Col xs={24} md={8}><Form.Item name={[f.name, 'orderingDoctorName']} label="Bác sĩ chỉ định"><Input maxLength={300} /></Form.Item></Col>
                    <Col xs={24}><Form.Item name={[f.name, 'clinicalInfo']} label="Lâm sàng"><Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} maxLength={2000} /></Form.Item></Col>
                  </Row>
                </Card>
              ))}
              <Button icon={<PlusOutlined />} onClick={() => add(newLine())}>Thêm dịch vụ</Button>
            </Space>
          )}
        </Form.List>
      </Form>
      <PatientFormModal open={newPatient} patient={null} onClose={() => setNewPatient(false)} onSaved={(n) => setSearch(n)} />
    </Modal>
  )
}
