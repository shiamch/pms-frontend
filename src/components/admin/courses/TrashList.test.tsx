import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TrashItem } from '@/types/course'
import { AdminProviders } from '../AdminProviders'
import { TrashList } from './TrashList'

const trashApi = vi.hoisted(() => ({
    listTrash: vi.fn(),
    restoreTrash: vi.fn(),
    deleteForever: vi.fn(),
}))
vi.mock('@/lib/admin/trash-api', () => trashApi)

const lesson: TrashItem = {
    type: 'lesson',
    id: 11,
    title: 'Install',
    courseId: 3,
    courseTitle: 'Node basics',
    willBePublic: false,
    separateItems: 0,
    deletedAt: '2026-12-26T10:00:00Z',
}
const course: TrashItem = {
    ...lesson,
    type: 'course',
    id: 4,
    title: 'React',
    courseTitle: 'React',
    willBePublic: true,
}

const renderList = async (...data: TrashItem[]) => {
    trashApi.listTrash.mockResolvedValue({
        data,
        total: data.length,
        currentPage: 1,
        perPage: 10,
    })
    render(
        <AdminProviders>
            <TrashList />
        </AdminProviders>,
    )
    if (data[0]) await screen.findByText(data[0].title)
}

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

describe('TrashList', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        trashApi.restoreTrash.mockResolvedValue(undefined)
        trashApi.deleteForever.mockResolvedValue(undefined)
    })

    it('says when it is empty', async () => {
        await renderList()
        expect(await screen.findByText('The trash is empty')).toBeInTheDocument()
    })

    it('restores a draft at once and reloads', async () => {
        await renderList(lesson)
        expect(screen.getByText('Lesson')).toBeInTheDocument()
        expect(screen.getByText(/From Node basics/)).toBeInTheDocument()
        await click('Restore Install')
        expect(trashApi.restoreTrash).toHaveBeenCalledWith([lesson])
        await waitFor(() => expect(trashApi.listTrash).toHaveBeenCalledTimes(2))
    })

    it('asks before restoring something visitors will see', async () => {
        await renderList(course)
        await click('Restore React')
        expect(
            await screen.findByText(
                'It was published, so visitors will see it again at once.',
            ),
        ).toBeInTheDocument()
        expect(trashApi.restoreTrash).not.toHaveBeenCalled()
        await click('Restore and publish')
        expect(trashApi.restoreTrash).toHaveBeenCalledWith([course])
    })

    it('asks before deleting forever', async () => {
        await renderList(course)
        await click('Delete React forever')
        expect(
            await screen.findByText(/student progress are deleted too/),
        ).toBeInTheDocument()
        expect(trashApi.deleteForever).not.toHaveBeenCalled()
        await click('Delete')
        expect(trashApi.deleteForever).toHaveBeenCalledWith(course)
    })

    it('warns that items trashed earlier are deleted too', async () => {
        await renderList({ ...course, separateItems: 2 })
        await click('Delete React forever')
        expect(
            await screen.findByText(/^2 other items in this trash came from it/),
        ).toBeInTheDocument()
    })

    it('shows why an item cannot be restored yet', async () => {
        const config = { headers: new AxiosHeaders() }
        trashApi.restoreTrash.mockRejectedValue(
            new AxiosError('fail', 'ERR', config, undefined, {
                status: 409,
                data: { errors: [{ msg: 'Restore the section first.' }] },
                statusText: '',
                headers: {},
                config,
            }),
        )
        await renderList(lesson)
        await click('Restore Install')
        expect(await screen.findByText('Restore the section first.')).toBeInTheDocument()
    })
})
