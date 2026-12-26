'use client'

import { AntdRegistry } from '@ant-design/nextjs-registry'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App, ConfigProvider, type ThemeConfig } from 'antd'
import { useState, type ReactNode } from 'react'

/** "Quiet Neutral" look: zinc greys, near-black primary, hairline borders, no shadows. */
const zinc = {
    50: '#fafafa',
    100: '#f4f4f5',
    200: '#e4e4e7',
    500: '#71717a',
    700: '#3f3f46',
    900: '#18181b',
    950: '#09090b',
}

const theme: ThemeConfig = {
    token: {
        colorPrimary: zinc[900],
        colorInfo: zinc[900],
        colorLink: zinc[900],
        colorText: zinc[950],
        colorTextSecondary: zinc[500],
        colorBorder: zinc[200],
        colorBorderSecondary: zinc[200],
        colorBgLayout: '#ffffff',
        colorFillSecondary: zinc[100],
        borderRadius: 8,
        controlHeight: 36,
        fontFamily: 'var(--font-geist-sans), Inter, system-ui, sans-serif',
        boxShadowTertiary: 'none',
    },
    components: {
        Layout: {
            bodyBg: '#ffffff',
            headerBg: '#ffffff',
            siderBg: zinc[50],
            lightSiderBg: zinc[50],
            lightTriggerBg: zinc[50],
            lightTriggerColor: zinc[500],
            headerHeight: 56,
        },
        Menu: {
            itemBg: 'transparent',
            itemColor: zinc[700],
            itemHoverBg: zinc[100],
            itemSelectedBg: '#f0f0f2',
            itemSelectedColor: zinc[950],
            itemBorderRadius: 6,
            itemHeight: 34,
            itemMarginInline: 12,
            itemMarginBlock: 2,
            iconSize: 15,
            fontSize: 13,
        },
        Card: { headerFontSize: 14 },
        Table: {
            headerBg: '#ffffff',
            headerColor: zinc[500],
            headerSplitColor: 'transparent',
        },
        Button: { primaryShadow: 'none', defaultShadow: 'none', dangerShadow: 'none' },
        Tag: { defaultBg: zinc[100], defaultColor: zinc[700] },
    },
}

/** antd styles, theme and React Query for every admin page. */
export const AdminProviders = ({ children }: { children: ReactNode }) => {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
            }),
    )
    return (
        <AntdRegistry>
            <ConfigProvider theme={theme}>
                <App>
                    <QueryClientProvider client={queryClient}>
                        {children}
                    </QueryClientProvider>
                </App>
            </ConfigProvider>
        </AntdRegistry>
    )
}
