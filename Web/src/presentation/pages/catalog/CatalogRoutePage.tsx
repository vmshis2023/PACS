import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Button } from 'antd'
import { SafetyCertificateOutlined } from '@ant-design/icons'
import { useAuth } from '@/presentation/providers/AuthContext'
import { RolePermissionsDrawer } from '../system/RolePermissionsDrawer'
import { CatalogPage } from './CatalogPage'

/** Danh mục nhóm "he-thong" chỉ dành cho tài khoản quản trị. Riêng nhóm người dùng có nút Phân quyền. */
export const CatalogRoutePage = ({ group }: { group: 'danh-muc' | 'he-thong' }) => {
  const { name = '' } = useParams()
  const { session } = useAuth()
  const [role, setRole] = useState<{ id: number; title: string } | null>(null)
  if (group === 'he-thong' && !session?.user.isAdmin) return <Navigate to="/" replace />
  return (
    <>
      <CatalogPage
        name={name}
        rowExtra={
          name === 'vai-tro'
            ? (r) => <Button type="text" icon={<SafetyCertificateOutlined />} title="Phân quyền" onClick={() => setRole({ id: Number(r.IdVaiTro), title: String(r.TenVaiTro) })} />
            : undefined
        }
      />
      <RolePermissionsDrawer role={role} onClose={() => setRole(null)} />
    </>
  )
}
