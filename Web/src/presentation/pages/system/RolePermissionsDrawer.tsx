import { useEffect, useMemo, useState } from 'react'
import { App, Button, Checkbox, Drawer, Space, Spin, Typography } from 'antd'
import { usePermissions, useRolePermissions, useSaveRolePermissions } from '@/presentation/hooks/useAdmin'

interface Props {
  role: { id: number; title: string } | null
  onClose: () => void
}

/** Chọn các quyền cho một nhóm người dùng, gom theo chức năng. */
export const RolePermissionsDrawer = ({ role, onClose }: Props) => {
  const { message } = App.useApp()
  const all = usePermissions(role !== null)
  const current = useRolePermissions(role?.id ?? null)
  const save = useSaveRolePermissions()
  const [codes, setCodes] = useState<string[]>([])

  useEffect(() => {
    if (current.data) setCodes(current.data)
  }, [current.data, role?.id])

  const groups = useMemo(() => {
    const m = new Map<string, { code: string; label: string }[]>()
    for (const p of all.data ?? []) m.set(p.group, [...(m.get(p.group) ?? []), p])
    return [...m.entries()]
  }, [all.data])

  const submit = async () => {
    try {
      await save.mutateAsync({ roleId: role!.id, codes })
      message.success('Đã lưu phân quyền')
      onClose()
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <Drawer
      open={role !== null}
      onClose={onClose}
      size="min(460px, 100vw)"
      title={`Phân quyền nhóm: ${role?.title ?? ''}`}
      footer={
        <Space>
          <Button onClick={onClose}>Thoát</Button>
          <Button type="primary" loading={save.isPending} onClick={submit}>Lưu</Button>
        </Space>
      }
    >
      {all.isLoading || current.isLoading ? (
        <Spin />
      ) : (
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          {groups.map(([group, perms]) => (
            <div key={group}>
              <Typography.Text strong>{group}</Typography.Text>
              <div>
                <Checkbox.Group
                  style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}
                  value={codes}
                  options={perms.map((p) => ({ value: p.code, label: p.label }))}
                  onChange={(v) => setCodes((old) => [...old.filter((c) => !perms.some((p) => p.code === c)), ...(v as string[])])}
                />
              </div>
            </div>
          ))}
        </Space>
      )}
    </Drawer>
  )
}
