import type { ReactNode } from 'react'
import { siteFontClass } from '@/lib/site-fonts'

/**
 * The look and language of the public site. The admin preview uses it too; the
 * admin panel itself stays English, so `lang` is here and not on `<html>`.
 */
export const SiteFrame = ({ children }: { children: ReactNode }) => (
    <div lang="bn" className={`${siteFontClass} site flex flex-1 flex-col`}>
        {children}
    </div>
)
