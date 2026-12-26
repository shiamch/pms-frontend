import type { Metadata } from 'next'
import { TrashList } from '@/components/admin/courses/TrashList'

export const metadata: Metadata = { title: 'Trash' }

/** Trash of courses, sections and lessons. */
const TrashPage = () => <TrashList />

export default TrashPage
