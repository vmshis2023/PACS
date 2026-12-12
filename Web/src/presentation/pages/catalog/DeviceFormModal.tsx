import { useEffect } from 'react'
import { App, Col, Form, Input, InputNumber, Modal, Row, Select, Switch } from 'antd'
import type { Device, DeviceInput, Modality } from '@/domain/entities'
import { useSaveDevice } from '@/presentation/hooks/useDevices'

const EMPTY: DeviceInput = {
  code: '', name: '', aeTitle: '', modalityCode: '', stationName: '', manufacturer: '', modelName: '', serialNumber: '',
  ipAddress: '', port: null, hasWorklist: false, hasMpps: false, allowStore: true, active: true, note: '',
}

interface Props {
  open: boolean
  /** null: thêm mới */
  device: Device | null
  modalities: Modality[]
  onClose: () => void
}

export const DeviceFormModal = ({ open, device, modalities, onClose }: Props) => {
  const [form] = Form.useForm<DeviceInput>()
  const { message } = App.useApp()
  const save = useSaveDevice()

  useEffect(() => {
    if (open) form.setFieldsValue(device ? { ...device } : EMPTY)
  }, [open, device, form])

  const submit = async () => {
    const input = await form.validateFields()
    try {
      await save.mutateAsync({ id: device?.id ?? null, input: { ...EMPTY, ...input } })
      message.success(device ? 'Đã lưu thiết bị' : 'Đã thêm thiết bị')
      onClose()
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Modal
      open={open}
      title={device ? `Sửa thiết bị: ${device.name}` : 'Thêm thiết bị'}
      width="min(760px, calc(100vw - 16px))"
      okText="Lưu"
      cancelText="Huỷ"
      confirmLoading={save.isPending}
      onOk={submit}
      onCancel={onClose}
      destroyOnHidden
      maskClosable={false}
    >
      <Form form={form} layout="vertical" initialValues={EMPTY}>
        <Row gutter={12}>
          <Col xs={24} md={8}>
            <Form.Item name="code" label="Mã thiết bị" rules={[{ required: true, message: 'Nhập mã thiết bị' }, { max: 50 }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={16}>
            <Form.Item name="name" label="Tên thiết bị" rules={[{ required: true, message: 'Nhập tên thiết bị' }, { max: 200 }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="modalityCode" label="Loại thiết bị (Modality)" rules={[{ required: true, message: 'Chọn loại thiết bị' }]}>
              <Select showSearch optionFilterProp="label" options={modalities.map((m) => ({ value: m.code, label: `${m.code} - ${m.name}` }))} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="aeTitle" label="AE Title (DICOM)" tooltip="Tối đa 16 ký tự. Để trống với thiết bị không phải DICOM" rules={[{ max: 16 }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="stationName" label="Station Name" rules={[{ max: 16 }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="manufacturer" label="Hãng sản xuất">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="modelName" label="Model">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="serialNumber" label="Số seri">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="ipAddress" label="Địa chỉ IP">
              <Input />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="port" label="Cổng DICOM">
              <InputNumber min={1} max={65535} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="hasWorklist" label="Lấy worklist" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="hasMpps" label="Gửi MPPS" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="allowStore" label="Cho phép gửi ảnh" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="active" label="Đang sử dụng" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col xs={24} md={24}>
            <Form.Item name="note" label="Ghi chú">
              <Input.TextArea rows={2} maxLength={500} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}
