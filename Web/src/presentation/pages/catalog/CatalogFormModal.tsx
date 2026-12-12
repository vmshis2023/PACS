import { useEffect } from 'react'
import { App, Col, Form, Input, InputNumber, Modal, Row, Select } from 'antd'
import type { CatalogFieldMeta, CatalogMeta, CatalogRow } from '@/domain/entities'
import { useLookups, useSaveCatalogRow } from '@/presentation/hooks/useAdmin'

const toForm = (meta: CatalogMeta, row: CatalogRow | null) => {
  const v: Record<string, unknown> = {}
  for (const f of meta.fields) {
    const raw = row ? row[f.column] : f.default
    if (raw === null || raw === undefined || raw === '') v[f.column] = undefined
    else if (f.type === 'Select' || f.type === 'Lookup') v[f.column] = String(raw)
    else if (f.type === 'Int' || f.type === 'Decimal') v[f.column] = Number(raw)
    else v[f.column] = raw
  }
  return v
}

const FieldInput = ({ field, editing }: { field: CatalogFieldMeta; editing: boolean }) => {
  const lookups = useLookups(field.type === 'Lookup' ? field.lookup : null)
  const disabled = editing && field.readOnlyOnEdit
  if (field.type === 'Select')
    return <Select disabled={disabled} options={(field.options ?? []).map((o) => ({ value: o.value, label: o.label }))} />
  if (field.type === 'Lookup')
    return (
      <Select
        allowClear
        showSearch
        optionFilterProp="label"
        disabled={disabled}
        loading={lookups.isLoading}
        options={(lookups.data ?? []).map((l) => ({ value: l.value, label: l.code ? `${l.code} - ${l.label}` : l.label }))}
      />
    )
  if (field.type === 'Int') return <InputNumber disabled={disabled} precision={0} style={{ width: '100%' }} />
  if (field.type === 'Decimal') return <InputNumber disabled={disabled} style={{ width: '100%' }} />
  if (field.type === 'TextArea') return <Input.TextArea disabled={disabled} autoSize={{ minRows: 2, maxRows: 6 }} maxLength={field.maxLength || undefined} />
  return <Input disabled={disabled} maxLength={field.maxLength || undefined} />
}

interface Props {
  open: boolean
  meta: CatalogMeta
  /** null: thêm mới */
  row: CatalogRow | null
  onClose: () => void
}

/** Form thêm/sửa dựng tự động theo mô tả danh mục. */
export const CatalogFormModal = ({ open, meta, row, onClose }: Props) => {
  const [form] = Form.useForm()
  const { message } = App.useApp()
  const save = useSaveCatalogRow(meta)
  const editing = row !== null

  useEffect(() => {
    if (open) form.setFieldsValue(toForm(meta, row))
  }, [open, meta, row, form])

  const submit = async (keepOpen: boolean) => {
    const values = (await form.validateFields()) as CatalogRow
    const payload: CatalogRow = {}
    for (const f of meta.fields) payload[f.column] = values[f.column] ?? null
    try {
      await save.mutateAsync({ key: editing ? String(row[meta.key]) : null, row: payload })
      message.success(editing ? 'Đã lưu' : 'Đã thêm')
      if (keepOpen && !editing) form.setFieldsValue(toForm(meta, null))
      else onClose()
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Modal
      open={open}
      title={`${editing ? 'Sửa' : 'Thêm'} - ${meta.title}`}
      onCancel={onClose}
      destroyOnHidden
      width="min(820px, calc(100vw - 16px))"
      okText="Lưu"
      cancelText="Thoát"
      confirmLoading={save.isPending}
      onOk={() => submit(false)}
      footer={(_, { OkBtn, CancelBtn }) => (
        <>
          <CancelBtn />
          {!editing && (
            <button type="button" className="ant-btn ant-btn-default" onClick={() => submit(true)}>
              <span>Lưu và thêm tiếp</span>
            </button>
          )}
          <OkBtn />
        </>
      )}
    >
      <Form form={form} layout="vertical">
        <Row gutter={12}>
          {meta.fields.map((f) => (
            <Col key={f.column} xs={24} md={f.type === 'TextArea' ? 24 : 12}>
              <Form.Item
                name={f.column}
                label={f.label}
                rules={[
                  ...(f.required ? [{ required: true, message: `${f.label} là bắt buộc` }] : []),
                  ...(f.maxLength > 0 && (f.type === 'Text' || f.type === 'TextArea') ? [{ max: f.maxLength, message: `Tối đa ${f.maxLength} ký tự` }] : []),
                ]}
              >
                <FieldInput field={f} editing={editing} />
              </Form.Item>
            </Col>
          ))}
        </Row>
      </Form>
    </Modal>
  )
}
