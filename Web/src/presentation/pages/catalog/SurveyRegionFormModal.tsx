import { useEffect } from 'react'
import { App, Button, Checkbox, Col, Form, Input, InputNumber, Modal, Radio, Row, Select, Space, Switch } from 'antd'
import type { PrintTemplate, ServiceGroup, SurveyRegion, SurveyRegionInput } from '@/domain/entities'
import { RichTextEditor } from '@/presentation/components/rich-text-editor/RichTextEditor'
import { useSaveSurveyRegion } from '@/presentation/hooks/useSurvey'

const EMPTY: SurveyRegionInput = {
  code: '', name: '', serviceGroupId: null, imageSize: '', technique: '', description: '', conclusion: '', recommendation: '', hisCode: '',
  allowContinuous: false, showConclusion: true, order: 0, active: true, templates: [],
}

interface Props {
  open: boolean
  region: SurveyRegion | null
  groups: ServiceGroup[]
  templates: PrintTemplate[]
  onClose: () => void
}

export const SurveyRegionFormModal = ({ open, region, groups, templates, onClose }: Props) => {
  const [form] = Form.useForm<SurveyRegionInput>()
  const { message } = App.useApp()
  const save = useSaveSurveyRegion()
  useEffect(() => {
    if (open) form.setFieldsValue(region ? { ...region } : EMPTY)
  }, [open, region, form])

  const submit = async (keepOpen: boolean) => {
    const v = await form.validateFields()
    const input = { ...EMPTY, ...form.getFieldsValue(true), ...v }
    try {
      await save.mutateAsync({ id: region?.id ?? null, input })
      message.success(region ? 'Đã lưu vùng khảo sát' : 'Đã thêm vùng khảo sát')
      if (keepOpen && input.allowContinuous) form.setFieldsValue({ ...EMPTY, serviceGroupId: input.serviceGroupId, allowContinuous: true })
      else onClose()
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Modal open={open} title={region ? 'Sửa vùng khảo sát' : 'Thêm vùng khảo sát'} onCancel={onClose} destroyOnHidden width="min(980px, calc(100vw - 16px))" style={{ top: 24 }}
      footer={
        <Space>
          <Button onClick={onClose}>Thoát (Esc)</Button>
          {!region && <Button loading={save.isPending} onClick={() => submit(true)}>Lưu và thêm tiếp</Button>}
          <Button type="primary" loading={save.isPending} onClick={() => submit(false)}>Lưu</Button>
        </Space>
      }>
      <Form form={form} layout="vertical" onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void submit(false) } }}>
        <Row gutter={12}>
          <Col xs={12} md={6}>
            <Form.Item name="code" label="Mã vùng KS" rules={[{ required: true, whitespace: true, message: 'Bắt buộc' }, { max: 30 }]}><Input /></Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="name" label="Tên vùng KS" rules={[{ required: true, whitespace: true, message: 'Bắt buộc' }, { max: 200 }]}><Input /></Form.Item>
          </Col>
          <Col xs={12} md={6}>
            <Form.Item name="serviceGroupId" label="Loại dịch vụ">
              <Select allowClear showSearch optionFilterProp="label" placeholder="Dùng chung" options={groups.map((g) => ({ value: g.id, label: g.name }))} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={12}>
          <Col xs={12} md={6}><Form.Item name="imageSize" label="Kích thước ảnh"><Input placeholder="100x200" /></Form.Item></Col>
          <Col xs={12} md={6}><Form.Item name="order" label="STT"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={24} md={12}>
            <Form.Item label="Mẫu in kết quả được dùng (chọn nhiều, đánh dấu mẫu mặc định)" shouldUpdate>
              {() => {
                const links: SurveyRegionInput['templates'] = form.getFieldValue('templates') ?? []
                return (
                  <Space orientation="vertical" style={{ width: '100%' }}>
                    <Select mode="multiple" allowClear optionFilterProp="label" placeholder="Chọn mẫu in" value={links.map((l) => l.printTemplateId)}
                      options={templates.map((t) => ({ value: t.id, label: `${t.code} - ${t.name}` }))}
                      onChange={(ids: number[]) => form.setFieldValue('templates', ids.map((id) => ({ printTemplateId: id, isDefault: links.find((l) => l.printTemplateId === id)?.isDefault ?? false })))} />
                    {links.length > 0 && (
                      <Radio.Group value={links.find((l) => l.isDefault)?.printTemplateId ?? null}
                        onChange={(e) => form.setFieldValue('templates', links.map((l) => ({ ...l, isDefault: l.printTemplateId === e.target.value })))}>
                        {links.map((l) => (
                          <Radio key={l.printTemplateId} value={l.printTemplateId}>
                            {templates.find((t) => t.id === l.printTemplateId)?.code ?? l.printTemplateId} (mặc định)
                          </Radio>
                        ))}
                      </Radio.Group>
                    )}
                  </Space>
                )
              }}
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="technique" label="Kỹ thuật"><Input.TextArea autoSize={{ minRows: 1, maxRows: 3 }} maxLength={2000} /></Form.Item>
        <Form.Item name="description" label="Mô tả"><RichTextEditor minHeight={260} placeholder="Nội dung mô tả mặc định..." /></Form.Item>
        <Form.Item name="conclusion" label="Kết luận"><Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} maxLength={2000} /></Form.Item>
        <Form.Item name="hisCode" label="Mã HIS" rules={[{ max: 50 }]}><Input /></Form.Item>
        <Form.Item name="recommendation" label="Đề nghị"><Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} maxLength={1000} /></Form.Item>
        <Space size={24} wrap>
          <Form.Item name="allowContinuous" valuePropName="checked" noStyle><Checkbox>Cho phép nhập liên tục</Checkbox></Form.Item>
          <Form.Item name="showConclusion" valuePropName="checked" noStyle><Checkbox>Hiển thị Kết luận/Đề nghị khi nhập trả kết quả</Checkbox></Form.Item>
          <Form.Item name="active" valuePropName="checked" noStyle><Switch checkedChildren="Hiệu lực" unCheckedChildren="Ngưng" /></Form.Item>
        </Space>
      </Form>
    </Modal>
  )
}
