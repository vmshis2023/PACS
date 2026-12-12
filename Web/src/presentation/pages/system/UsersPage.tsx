import { useEffect, useState } from 'react'
import { Alert, App, Button, Card, Form, Input, Modal, Select, Space, Table, Tag, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, UnlockOutlined } from '@ant-design/icons'
import type { SystemUser, SystemUserInput } from '@/domain/entities'
import { useLookups, useSaveUser, useSystemUsers, useUserAction } from '@/presentation/hooks/useAdmin'

const EMPTY: SystemUserInput = { username: '', password: '', employeeId: null, coSoId: 0, status: 1, roleIds: [] }

const opts = (data?: { value: string; code: string | null; label: string }[]) =>
  (data ?? []).map((l) => ({ value: Number(l.value), label: l.code ? `${l.code} - ${l.label}` : l.label }))

const UserForm = ({ open, user, onClose }: { open: boolean; user: SystemUser | null; onClose: () => void }) => {
  const [form] = Form.useForm<SystemUserInput>()
  const { message } = App.useApp()
  const save = useSaveUser()
  const coSo = useLookups('co-so')
  const staff = useLookups('nhan-vien')
  const roles = useLookups('vai-tro')

  useEffect(() => {
    if (open) form.setFieldsValue(user ? { ...user, password: '' } : EMPTY)
  }, [open, user, form])

  const submit = async () => {
    const v = await form.validateFields()
    try {
      await save.mutateAsync({ id: user?.id ?? null, input: { ...EMPTY, ...v, roleIds: v.roleIds ?? [] } })
      message.success(user ? 'Đã lưu tài khoản' : 'Đã tạo tài khoản')
      onClose()
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Modal open={open} title={user ? 'Sửa tài khoản' : 'Thêm tài khoản'} onCancel={onClose} destroyOnHidden width="min(560px, calc(100vw - 16px))" okText="Lưu" cancelText="Thoát" confirmLoading={save.isPending} onOk={submit}>
      <Form form={form} layout="vertical" autoComplete="off">
        <Form.Item name="username" label="Tên đăng nhập" rules={[{ required: true, min: 3, max: 50, message: 'Từ 3 đến 50 ký tự' }]}><Input autoComplete="off" /></Form.Item>
        <Form.Item name="password" label={user ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu'} rules={[{ required: !user, min: 8, message: 'Tối thiểu 8 ký tự' }]}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="coSoId" label="Cơ sở" rules={[{ required: true, type: 'number', min: 1, message: 'Chọn cơ sở' }]}>
          <Select showSearch optionFilterProp="label" options={opts(coSo.data)} />
        </Form.Item>
        <Form.Item name="employeeId" label="Nhân viên"><Select allowClear showSearch optionFilterProp="label" options={opts(staff.data)} /></Form.Item>
        <Form.Item name="roleIds" label="Nhóm người dùng"><Select mode="multiple" optionFilterProp="label" options={opts(roles.data)} /></Form.Item>
        <Form.Item name="status" label="Trạng thái"><Select options={[{ value: 1, label: 'Hoạt động' }, { value: 0, label: 'Ngưng' }]} /></Form.Item>
      </Form>
    </Modal>
  )
}

export const UsersPage = () => {
  const { modal, message } = App.useApp()
  const [keyword, setKeyword] = useState<string>()
  const [editing, setEditing] = useState<{ open: boolean; user: SystemUser | null }>({ open: false, user: null })
  const users = useSystemUsers(keyword)
  const action = useUserAction()
  const roles = useLookups('vai-tro')
  const roleName = (id: number) => roles.data?.find((r) => Number(r.value) === id)?.label ?? id

  const run = async (id: number, a: 'unlock' | 'remove', ok: string) => {
    try {
      await action.mutateAsync({ id, action: a })
      message.success(ok)
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  const columns: ColumnsType<SystemUser> = [
    { title: 'Tên đăng nhập', dataIndex: 'username', width: 160 },
    { title: 'Nhân viên', dataIndex: 'employeeName', ellipsis: true },
    { title: 'Cơ sở', dataIndex: 'coSoName', width: 160, ellipsis: true },
    { title: 'Nhóm', dataIndex: 'roleIds', width: 220, render: (ids: number[]) => ids.map((i) => <Tag key={i}>{roleName(i)}</Tag>) },
    { title: 'Đăng nhập cuối', dataIndex: 'lastLogin', width: 160, render: (v: string | null) => (v ? new Date(v).toLocaleString('vi-VN') : '') },
    {
      title: 'Trạng thái', width: 130,
      render: (_, u) => (u.lockedUntil && new Date(u.lockedUntil) > new Date() ? <Tag color="red">Đang khoá</Tag> : <Tag color={u.status === 1 ? 'green' : 'default'}>{u.status === 1 ? 'Hoạt động' : 'Ngưng'}</Tag>),
    },
    {
      title: '', width: 130, fixed: 'right',
      render: (_, u) => (
        <Space size={0}>
          <Button type="text" icon={<UnlockOutlined />} title="Mở khoá, đặt lại số lần sai" onClick={() => run(u.id, 'unlock', 'Đã mở khoá')} />
          <Button type="text" icon={<EditOutlined />} title="Sửa" onClick={() => setEditing({ open: true, user: u })} />
          <Button type="text" danger icon={<DeleteOutlined />} title="Xoá"
            onClick={() => modal.confirm({ title: 'Xoá tài khoản?', content: `Xoá "${u.username}". Tài khoản đã có nhật ký sẽ không xoá được, khi đó hãy chuyển sang Ngưng.`, okText: 'Xoá', cancelText: 'Huỷ', okButtonProps: { danger: true }, onOk: () => run(u.id, 'remove', 'Đã xoá tài khoản') })} />
        </Space>
      ),
    },
  ]

  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={4} style={{ margin: 0 }}>Người dùng hệ thống</Typography.Title>
      <Card size="small">
        <Form layout="inline" style={{ rowGap: 8 }} onFinish={(v: { keyword?: string }) => setKeyword(v.keyword?.trim() || undefined)}>
          <Form.Item name="keyword" label="Từ khoá"><Input allowClear placeholder="Tên đăng nhập, nhân viên" style={{ width: 260 }} /></Form.Item>
          <Form.Item>
            <Space wrap>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>Tìm kiếm</Button>
              <Button icon={<ReloadOutlined />} onClick={() => users.refetch()}>Tải lại</Button>
              <Button type="primary" ghost icon={<PlusOutlined />} onClick={() => setEditing({ open: true, user: null })}>Thêm mới</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
      {users.isError && <Alert type="error" showIcon title={(users.error as Error).message} />}
      <Table<SystemUser> rowKey="id" size="small" bordered loading={users.isFetching} dataSource={users.data ?? []} columns={columns} scroll={{ x: 1000 }}
        pagination={{ pageSize: 20, showTotal: (t) => `${t} tài khoản` }} onRow={(u) => ({ onDoubleClick: () => setEditing({ open: true, user: u }) })} />
      <UserForm open={editing.open} user={editing.user} onClose={() => setEditing({ open: false, user: null })} />
    </Space>
  )
}
