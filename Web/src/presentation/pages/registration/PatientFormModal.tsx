import { useEffect } from 'react'
import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Radio, Row } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import type { Patient, PatientInput } from '@/domain/entities'
import { useSavePatient } from '@/presentation/hooks/useAdmin'

interface FormValues extends Omit<PatientInput, 'birthDate'> {
  birthDate: Dayjs | null
}

const EMPTY: FormValues = { patientId: '', fullName: '', sex: 'M', birthDate: null, birthYear: null, phone: '', address: '', cccd: '', bhyt: '' }

interface Props {
  open: boolean
  /** null: thêm mới */
  patient: Patient | null
  onClose: () => void
  onSaved?: (fullName: string) => void
}

/** Thêm/sửa người bệnh. Mã người bệnh để trống thì hệ thống tự cấp; đã cấp rồi thì không đổi vì đã gắn với ảnh. */
export const PatientFormModal = ({ open, patient, onClose, onSaved }: Props) => {
  const [form] = Form.useForm<FormValues>()
  const { message } = App.useApp()
  const save = useSavePatient()

  useEffect(() => {
    if (open) form.setFieldsValue(patient ? { ...patient, birthDate: patient.birthDate ? dayjs(patient.birthDate) : null } : EMPTY)
  }, [open, patient, form])

  const submit = async () => {
    const v = await form.validateFields()
    try {
      await save.mutateAsync({ id: patient?.id ?? null, input: { ...EMPTY, ...v, birthDate: v.birthDate ? v.birthDate.format('YYYY-MM-DD') : null } })
      message.success(patient ? 'Đã lưu người bệnh' : 'Đã thêm người bệnh')
      onSaved?.(v.fullName)
      onClose()
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Modal open={open} title={patient ? 'Sửa người bệnh' : 'Thêm người bệnh'} onCancel={onClose} destroyOnHidden width="min(720px, calc(100vw - 16px))" okText="Lưu" cancelText="Thoát" confirmLoading={save.isPending} onOk={submit}>
      <Form form={form} layout="vertical">
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="patientId" label="Mã người bệnh" extra={patient ? undefined : 'Để trống để hệ thống tự cấp'}><Input disabled={!!patient} maxLength={64} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="fullName" label="Họ tên" rules={[{ required: true, whitespace: true, message: 'Bắt buộc' }]}><Input maxLength={250} /></Form.Item></Col>
          <Col xs={24} md={8}>
            <Form.Item name="sex" label="Giới tính">
              <Radio.Group options={[{ value: 'M', label: 'Nam' }, { value: 'F', label: 'Nữ' }, { value: 'O', label: 'Khác' }]} />
            </Form.Item>
          </Col>
          <Col xs={12} md={8}><Form.Item name="birthDate" label="Ngày sinh"><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs())} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="birthYear" label="Năm sinh (nếu không rõ ngày)"><InputNumber min={1890} max={dayjs().year()} style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="phone" label="Điện thoại"><Input maxLength={20} /></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="cccd" label="Số CCCD"><Input maxLength={20} /></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="bhyt" label="Số BHYT"><Input maxLength={30} /></Form.Item></Col>
          <Col xs={24}><Form.Item name="address" label="Địa chỉ"><Input.TextArea autoSize={{ minRows: 1, maxRows: 3 }} maxLength={1000} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  )
}
