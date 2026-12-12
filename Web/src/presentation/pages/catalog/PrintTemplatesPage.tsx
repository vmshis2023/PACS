import { useEffect, useState } from 'react'
import { Alert, App, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Switch, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DeleteOutlined, DownloadOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import type { PrintTemplate, PrintTemplateFilter, PrintTemplateInput } from '@/domain/entities'
import { IMAGE_SIZES } from '@/application/usecases/SurveyUseCases'
import { useDeletePrintTemplate, useImportPrintTemplates, usePrintTemplates, useSavePrintTemplate } from '@/presentation/hooks/useSurvey'
import { downloadCsv } from '@/presentation/utils/csv'
import { ImportButton } from './ImportButton'

const EMPTY: PrintTemplateInput = { code: '', name: '', order: 0, extraInfo: '', active: true }
const HEADER = ['Mã mẫu', 'Tên mẫu', 'STT', 'Mô tả thêm', 'Đang dùng']

const FormModal = ({ open, item, onClose }: { open: boolean; item: PrintTemplate | null; onClose: () => void }) => {
  const [form] = Form.useForm<PrintTemplateInput>()
  const { message } = App.useApp()
  const save = useSavePrintTemplate()
  useEffect(() => {
    if (open) form.setFieldsValue(item ? { ...item } : EMPTY)
  }, [open, item, form])

  const submit = async (keepOpen: boolean) => {
    const input = await form.validateFields()
    try {
      await save.mutateAsync({ id: item?.id ?? null, input: { ...EMPTY, ...input } })
      message.success(item ? 'Đã lưu mẫu' : 'Đã thêm mẫu')
      if (keepOpen) form.setFieldsValue(EMPTY)
      else onClose()
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Modal open={open} title={item ? 'Sửa mẫu trả kết quả' : 'Thêm mẫu trả kết quả'} onCancel={onClose} destroyOnHidden width="min(560px, calc(100vw - 16px))"
      footer={
        <Space>
          <Button onClick={onClose}>Thoát</Button>
          {!item && <Button loading={save.isPending} onClick={() => submit(true)}>Lưu và thêm tiếp</Button>}
          <Button type="primary" loading={save.isPending} onClick={() => submit(false)}>Lưu</Button>
        </Space>
      }>
      <Form form={form} layout="vertical">
        <Form.Item name="code" label="Mã mẫu (thường là tên tệp mẫu)" rules={[{ required: true, whitespace: true, message: 'Bắt buộc' }, { max: 100 }]}>
          <Input placeholder="maudoc_2anh.doc" />
        </Form.Item>
        <Form.Item name="name" label="Tên mẫu" rules={[{ required: true, whitespace: true, message: 'Bắt buộc' }, { max: 200 }]}>
          <Input />
        </Form.Item>
        <Form.Item name="order" label="STT hiển thị">
          <InputNumber style={{ width: 120 }} />
        </Form.Item>
        <Form.Item name="extraInfo" label="Mô tả thêm: kích thước các ảnh trên mẫu" extra="Dạng RộngxCao, nhiều ảnh cách nhau dấu ;  ví dụ 100x200;300x400 là ảnh 1 cỡ 100x200, ảnh 2 cỡ 300x400"
          rules={[{ validator: (_, v: string) => (!v || IMAGE_SIZES.test(v) ? Promise.resolve() : Promise.reject(new Error('Sai dạng, ví dụ 100x200;300x400'))) }]}>
          <Input placeholder="100x200;300x400" />
        </Form.Item>
        <Form.Item name="active" label="Đang sử dụng" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  )
}

export const PrintTemplatesPage = () => {
  const { modal, message } = App.useApp()
  const [form] = Form.useForm<{ keyword?: string; status?: string }>()
  const [filter, setFilter] = useState<PrintTemplateFilter>({})
  const [editing, setEditing] = useState<{ open: boolean; item: PrintTemplate | null }>({ open: false, item: null })
  const list = usePrintTemplates(filter)
  const remove = useDeletePrintTemplate()
  const importer = useImportPrintTemplates()

  const confirmDelete = (t: PrintTemplate) =>
    modal.confirm({
      title: 'Xoá mẫu?', content: `Xoá "${t.name}" (${t.code}). Mẫu đang gắn với vùng khảo sát sẽ không xoá được.`, okText: 'Xoá', cancelText: 'Huỷ', okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await remove.mutateAsync(t.id)
          message.success('Đã xoá mẫu')
        } catch (e) {
          message.error((e as Error).message)
        }
      },
    })

  const exportCsv = () => downloadCsv('mau-in-ket-qua.csv', HEADER, (list.data ?? []).map((t) => [t.code, t.name, t.order, t.extraInfo, t.active ? 1 : 0]))

  const columns: ColumnsType<PrintTemplate> = [
    { title: 'Mã', dataIndex: 'code', width: 220 },
    { title: 'Tên mẫu', dataIndex: 'name', ellipsis: true },
    { title: 'STT', dataIndex: 'order', width: 70 },
    { title: 'Mô tả thêm (kích thước ảnh)', dataIndex: 'extraInfo', width: 260 },
    { title: 'Số ảnh', dataIndex: 'imageCount', width: 80 },
    { title: 'Trạng thái', dataIndex: 'active', width: 110, render: (a: boolean) => <Tag color={a ? 'green' : 'default'}>{a ? 'Đang dùng' : 'Ngưng'}</Tag> },
    {
      title: '', width: 90,
      render: (_, t) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} title="Sửa" onClick={() => setEditing({ open: true, item: t })} />
          <Button type="text" danger icon={<DeleteOutlined />} title="Xoá" onClick={() => confirmDelete(t)} />
        </Space>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>Danh mục mẫu trả kết quả CĐHA</Typography.Title>
      <Card size="small">
        <Form form={form} layout="inline" initialValues={{ status: 'all' }} style={{ rowGap: 8 }}
          onFinish={(v) => setFilter({ keyword: v.keyword?.trim() || undefined, active: v.status === 'active' ? true : v.status === 'inactive' ? false : undefined })}>
          <Form.Item name="keyword" label="Từ khoá"><Input allowClear placeholder="Mã, tên, mô tả thêm" style={{ width: 260 }} /></Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select style={{ width: 150 }} options={[{ value: 'all', label: 'Tất cả' }, { value: 'active', label: 'Đang dùng' }, { value: 'inactive', label: 'Ngưng' }]} />
          </Form.Item>
          <Form.Item>
            <Space wrap>
            <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button>
            <Button icon={<ReloadOutlined />} onClick={() => list.refetch()}>Tải lại</Button>
            <Button type="primary" ghost icon={<PlusOutlined />} onClick={() => setEditing({ open: true, item: null })}>Thêm mới</Button>
            <ImportButton onRows={(rows) => importer.mutateAsync(rows.map((r) => ({ code: r[0] ?? '', name: r[1] ?? '', order: Number(r[2]) || 0, extraInfo: r[3] ?? '', active: (r[4] ?? '1').trim() !== '0' })))} />
            <Button icon={<DownloadOutlined />} onClick={exportCsv}>Export</Button>
          </Space>
          </Form.Item>
        </Form>
      </Card>
      {list.isError && <Alert type="error" showIcon title={(list.error as Error).message} />}
      <Table<PrintTemplate> rowKey="id" size="small" bordered loading={list.isFetching} dataSource={list.data ?? []} columns={columns}
        scroll={{ x: 900 }} pagination={{ pageSize: 20, showTotal: (t) => `${t} mẫu` }} onRow={(t) => ({ onDoubleClick: () => setEditing({ open: true, item: t }) })} />
      <FormModal open={editing.open} item={editing.item} onClose={() => setEditing({ open: false, item: null })} />
    </Space>
  )
}
