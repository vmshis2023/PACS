import { useMemo, useState } from 'react'
import { App, Button, Drawer, Dropdown, Grid, Layout, Menu, Tag } from 'antd'
import { DownOutlined, MenuOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { DonViLogo } from '@/presentation/components/DonViLogo'
import { ThemeToggle } from '@/presentation/components/ThemeToggle'
import { useCatalogSummaries } from '@/presentation/hooks/useAdmin'
import { useCan } from '@/presentation/providers/AuthContext'
import { useAuth } from '@/presentation/providers/AuthContext'
import { useThongTinDonVi } from '@/presentation/providers/ThongTinDonViContext'

const { Header, Content } = Layout

/** Mục menu cố định; các danh mục dùng bộ CRUD chung được nạp thêm từ máy chủ (xem useMemo bên dưới). */
const FIXED_CATALOGS = [
  { key: '/danh-muc/thiet-bi', label: 'Thiết bị' },
  { key: '/danh-muc/mau-in-ket-qua', label: 'Mẫu in kết quả CĐHA' },
  { key: '/danh-muc/vung-khao-sat', label: 'Vùng khảo sát' },
]

export const MainLayout = () => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { session, signOut } = useAuth()
  const { modal } = App.useApp()
  const donVi = useThongTinDonVi()
  const user = session?.user
  const mobile = !Grid.useBreakpoint().md
  const can = useCan()
  const summaries = useCatalogSummaries()
  const MENU = useMemo(() => {
    const dyn = (g: string) => (summaries.data ?? []).filter((c) => c.group === g).map((c) => ({ key: `/${g}/${c.name}`, label: c.title }))
    const items: { key: string; label: string; children?: { key: string; label: string }[] }[] = [
      ...(can('CACHUP.XEM') ? [{ key: '/', label: 'Ca chụp' }] : []),
      ...(can('BENHNHAN.XEM') || can('CHIDINH.XEM')
        ? [{ key: 'tiep-don', label: 'Tiếp đón', children: [...(can('BENHNHAN.XEM') ? [{ key: '/tiep-don/nguoi-benh', label: 'Người bệnh' }] : []), ...(can('CHIDINH.XEM') ? [{ key: '/tiep-don/chi-dinh', label: 'Chỉ định và worklist' }] : [])] }]
        : []),
      ...(can('DANHMUC.XEM') ? [{ key: 'danh-muc', label: 'Danh mục', children: [...FIXED_CATALOGS, ...dyn('danh-muc')] }] : []),
    ]
    if (user?.isAdmin)
      items.push({ key: 'he-thong', label: 'Hệ thống', children: [{ key: '/he-thong/nguoi-dung', label: 'Người dùng' }, ...dyn('he-thong')] })
    return items
  }, [summaries.data, user?.isAdmin, can])
  const [drawer, setDrawer] = useState(false)

  const dangXuat = () =>
    modal.confirm({
      title: 'Đăng xuất?',
      content: 'Bạn có chắc muốn đăng xuất khỏi hệ thống?',
      okText: 'Đăng xuất',
      cancelText: 'Huỷ',
      okButtonProps: { danger: true },
      onOk: signOut,
    })

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', gap: mobile ? 6 : 12, padding: mobile ? '0 8px' : '0 20px', borderBottom: '1px solid var(--app-border)' }}>
        <DonViLogo height={36} />
        {!mobile && <strong style={{ whiteSpace: 'nowrap' }}>{donVi.tenUngDung}</strong>}
        {mobile ? (
          <>
            <Button type="text" icon={<MenuOutlined />} onClick={() => setDrawer(true)} />
            <div style={{ flex: 1 }} />
            <Drawer placement="left" open={drawer} onClose={() => setDrawer(false)} size={260} title={donVi.tenUngDung} styles={{ body: { padding: 0 } }}>
              <Menu mode="inline" items={MENU} defaultOpenKeys={['tiep-don', 'danh-muc']} selectedKeys={[pathname]} onClick={(e) => { setDrawer(false); navigate(e.key) }} />
            </Drawer>
          </>
        ) : (
          <Menu mode="horizontal" style={{ flex: 1, minWidth: 0, borderBottom: 'none' }} items={MENU} selectedKeys={[pathname]} onClick={(e) => navigate(e.key)} />
        )}
        <ThemeToggle />
        <Dropdown
          trigger={['click']}
          menu={{ items: [{ key: 'out', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true, onClick: dangXuat }] }}
        >
          <Button type="text" icon={<UserOutlined />}>
            {!mobile && user?.fullName} {user?.isAdmin && <Tag color="red">Admin</Tag>}
            <DownOutlined />
          </Button>
        </Dropdown>
      </Header>
      <Content style={{ padding: mobile ? 12 : 24, minWidth: 0 }}>
        <Outlet />
      </Content>
    </Layout>
  )
}
