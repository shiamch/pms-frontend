'use client'

import {
    LogoutOutlined,
    MenuOutlined,
    SearchOutlined,
    UserOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
    Avatar,
    Button,
    Drawer,
    Dropdown,
    Grid,
    Input,
    type InputRef,
    Layout,
    Menu,
    Modal,
    Result,
    Spin,
    theme,
} from 'antd'
import { isAxiosError } from 'axios'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { logout, self } from '@/lib/admin/auth-api'
import { useAuthStore } from '@/lib/admin/auth-store'
import { getErrorMessage } from '@/lib/admin/errors'
import type { User } from '@/types/user'
import { confirmLeave, useUnsavedStore } from '@/lib/admin/unsaved-store'
import content from '@/content/admin.json'
import { activeMenuKey, adminMenuGroups } from './menu'
import { SiteRefreshNotice } from './SiteRefreshNotice'

const { Header, Sider, Content } = Layout

const Brand = ({ compact = false }: { compact?: boolean }) => (
    <Link
        href="/admin"
        aria-label="PMS Admin home"
        className={`flex items-center gap-2 truncate pt-5 pb-3.5 text-[15px] font-bold text-zinc-950 ${compact ? 'justify-center' : 'px-[22px]'}`}
    >
        <span className="inline-block size-[22px] shrink-0 rounded-md bg-zinc-900" />
        {!compact && content.brand}
    </Link>
)

const NavMenu = ({
    onNavigate,
    collapsed = false,
}: {
    onNavigate?: () => void
    collapsed?: boolean
}) => {
    const pathname = usePathname()
    const router = useRouter()
    const selected = activeMenuKey(pathname)
    return (
        <>
            {adminMenuGroups.map(({ group, items }) => (
                <div key={group}>
                    {!collapsed && (
                        <div className="px-[22px] pt-3 pb-1 text-[11px] font-semibold tracking-[0.08em] text-zinc-500 uppercase opacity-80">
                            {group}
                        </div>
                    )}
                    <Menu
                        mode="inline"
                        inlineCollapsed={collapsed}
                        selectedKeys={selected ? [selected] : []}
                        style={{ borderInlineEnd: 'none', background: 'transparent' }}
                        items={items.map((item) => ({
                            key: item.key,
                            icon: item.icon,
                            label: item.label,
                            onClick: () => {
                                if (!item.href || !confirmLeave()) return
                                useUnsavedStore.getState().setDirty(false)
                                onNavigate?.()
                                router.push(item.href)
                            },
                        }))}
                    />
                </div>
            ))}
        </>
    )
}

/** Header search: ⌘K / Ctrl+K focuses it, Enter searches the blog list. */
const HeaderSearch = () => {
    const router = useRouter()
    const ref = useRef<InputRef>(null)
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault()
                ref.current?.focus()
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])
    return (
        <Input
            ref={ref}
            aria-label="Search blogs"
            placeholder={content.searchPlaceholder}
            prefix={<SearchOutlined className="text-zinc-400" />}
            suffix={<kbd className="font-sans text-xs text-zinc-400">⌘K</kbd>}
            style={{ maxWidth: 320, height: 32 }}
            onPressEnter={(event) => {
                const q = event.currentTarget.value.trim()
                router.push(
                    q ? `/admin/blogs?q=${encodeURIComponent(q)}` : '/admin/blogs',
                )
            }}
        />
    )
}

const FullScreenSpinner = () => (
    <div className="flex min-h-screen items-center justify-center">
        <Spin size="large" />
    </div>
)

const isUnauthorized = (err: unknown) => isAxiosError(err) && err.response?.status === 401

const loginHref = (pathname: string) =>
    `/admin/login?returnTo=${encodeURIComponent(pathname)}`

const SelfError = ({ error, onRetry }: { error: unknown; onRetry: () => void }) => (
    <Result
        status="warning"
        title="Couldn't reach the server"
        subTitle={getErrorMessage(error)}
        extra={
            <Button type="primary" onClick={onRetry}>
                Retry
            </Button>
        }
    />
)

/**
 * Admin chrome: loads the owner, then shows the sidebar (desktop) or drawer (mobile).
 * If the session expires later, the page stays mounted (so unsaved work survives)
 * and a modal asks the owner to log in again in a new tab.
 */
export const AdminShell = ({ children }: { children: ReactNode }) => {
    const pathname = usePathname()
    const router = useRouter()
    const screens = Grid.useBreakpoint()
    const isDesktop = Boolean(screens.lg)
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [collapsed, setCollapsed] = useState(false)
    const [sessionExpired, setSessionExpired] = useState(false)
    const { user, setUser, logout: clearUser } = useAuthStore()
    const [lastOwner, setLastOwner] = useState<User | null>(null)
    const loggingOut = useRef(false)
    const queryClient = useQueryClient()
    const { token } = theme.useToken()

    const selfQuery = useQuery({ queryKey: ['self'], queryFn: self, retry: false })
    const owner = user ?? (sessionExpired ? lastOwner : selfQuery.data)

    useEffect(() => {
        if (selfQuery.data) setUser(selfQuery.data)
    }, [selfQuery.data, setUser])

    // Logged out from the start: go to login, then come back here.
    useEffect(() => {
        if (selfQuery.isError && isUnauthorized(selfQuery.error))
            router.replace(loginHref(pathname))
    }, [selfQuery.isError, selfQuery.error, router, pathname])

    // A failed token refresh clears the user while a page is open.
    useEffect(
        () =>
            useAuthStore.subscribe((state, previous) => {
                if (state.user) {
                    setLastOwner(state.user)
                    setSessionExpired(false)
                    return
                }
                if (previous.user && !loggingOut.current) setSessionExpired(true)
            }),
        [],
    )

    const logoutMutation = useMutation({
        mutationFn: logout,
        onSettled: () => {
            loggingOut.current = true
            clearUser()
            queryClient.clear()
            router.replace('/admin/login')
        },
    })

    if (!owner) {
        if (selfQuery.isError && !isUnauthorized(selfQuery.error)) {
            return (
                <SelfError error={selfQuery.error} onRetry={() => selfQuery.refetch()} />
            )
        }
        return <FullScreenSpinner />
    }

    const userMenu = {
        items: [
            {
                key: 'name',
                label: `${owner.firstName} ${owner.lastName}`,
                disabled: true,
            },
            { type: 'divider' as const },
            {
                key: 'logout',
                icon: <LogoutOutlined />,
                label: 'Logout',
                onClick: () => confirmLeave() && logoutMutation.mutate(),
            },
        ],
    }

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <SiteRefreshNotice />
            {isDesktop && (
                <Sider
                    theme="light"
                    width={210}
                    collapsible
                    collapsed={collapsed}
                    onCollapse={setCollapsed}
                    style={{ borderInlineEnd: `1px solid ${token.colorBorderSecondary}` }}
                >
                    <Brand compact={collapsed} />
                    <NavMenu collapsed={collapsed} />
                </Sider>
            )}
            <Drawer
                placement="left"
                open={!isDesktop && drawerOpen}
                onClose={() => setDrawerOpen(false)}
                size={260}
                styles={{ body: { padding: 0 } }}
                title={content.brand}
            >
                <NavMenu onNavigate={() => setDrawerOpen(false)} />
            </Drawer>
            <Layout>
                <Header
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        height: 56,
                        lineHeight: 'normal',
                        paddingInline: isDesktop ? 20 : 16,
                        background: token.colorBgContainer,
                        borderBottom: `1px solid ${token.colorBorderSecondary}`,
                    }}
                >
                    {!isDesktop && (
                        <Button
                            type="text"
                            icon={<MenuOutlined />}
                            aria-label="Open menu"
                            onClick={() => setDrawerOpen(true)}
                        />
                    )}
                    <HeaderSearch />
                    <span className="flex-1" />
                    <Dropdown menu={userMenu} trigger={['click']} placement="bottomRight">
                        <button
                            type="button"
                            aria-label="Account menu"
                            className="cursor-pointer rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-zinc-900"
                        >
                            <Avatar
                                size={30}
                                icon={<UserOutlined />}
                                style={{ background: token.colorPrimary, opacity: 0.85 }}
                            />
                        </button>
                    </Dropdown>
                </Header>
                <Content style={{ padding: isDesktop ? 22 : 16 }}>{children}</Content>
            </Layout>
            <Modal
                open={sessionExpired}
                title="Your session has expired"
                closable={false}
                maskClosable={false}
                keyboard={false}
                footer={[
                    <Button
                        key="login"
                        onClick={() =>
                            window.open(loginHref(pathname), '_blank', 'noopener')
                        }
                    >
                        Log in in a new tab
                    </Button>,
                    <Button
                        key="continue"
                        type="primary"
                        loading={selfQuery.isFetching}
                        onClick={() => selfQuery.refetch()}
                    >
                        I&apos;ve logged in, continue
                    </Button>,
                ]}
            >
                Log in again in a new tab, then come back and continue. Your unsaved work
                on this page is kept.
            </Modal>
        </Layout>
    )
}
