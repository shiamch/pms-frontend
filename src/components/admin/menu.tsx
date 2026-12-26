import {
    DashboardOutlined,
    FileTextOutlined,
    PictureOutlined,
    ReadOutlined,
    SettingOutlined,
    UserOutlined,
    WalletOutlined,
} from '@ant-design/icons'
import type { ReactNode } from 'react'
import content from '@/content/admin.json'

export interface AdminMenuItem {
    key: string
    /** null = section not built yet; shown disabled. */
    href: string | null
    label: string
    icon: ReactNode
}

export interface AdminMenuGroup {
    group: string
    items: AdminMenuItem[]
}

const icons: Record<string, ReactNode> = {
    dashboard: <DashboardOutlined />,
    blogs: <FileTextOutlined />,
    courses: <ReadOutlined />,
    media: <PictureOutlined />,
    users: <UserOutlined />,
    settings: <SettingOutlined />,
    expenses: <WalletOutlined />,
}

/** Admin navigation, read from `src/content/admin.json`. */
export const adminMenuGroups: AdminMenuGroup[] = content.nav.map(({ group, items }) => ({
    group,
    items: items.map((item) => ({ ...item, icon: icons[item.icon] })),
}))

/** Every menu item, flattened. */
export const adminMenu: AdminMenuItem[] = adminMenuGroups.flatMap((g) => g.items)

/** Finds the menu item for a path: the one with the longest matching href. */
export const activeMenuKey = (pathname: string) => {
    const matches = adminMenu.filter(
        (item): item is AdminMenuItem & { href: string } =>
            item.href !== null &&
            (pathname === item.href || pathname.startsWith(`${item.href}/`)),
    )
    matches.sort((a, b) => b.href.length - a.href.length)
    return matches[0]?.key
}
