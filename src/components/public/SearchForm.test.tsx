import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SearchForm } from './SearchForm'

describe('SearchForm', () => {
    it('sends the text as `q` to its page, without JavaScript', () => {
        render(
            <SearchForm
                action="/courses"
                label="Course খুঁজুন"
                placeholder="যেমন: JavaScript"
                q="react"
            />,
        )

        const field = screen.getByRole('searchbox', { name: 'Course খুঁজুন' })
        expect(field).toHaveAttribute('name', 'q')
        expect(field).toHaveValue('react')
        const form = screen.getByRole('search')
        expect(form).toHaveAttribute('action', '/courses')
        expect(form).toHaveAttribute('method', 'get')
        expect(screen.getByRole('button', { name: 'খুঁজুন' })).toHaveAttribute(
            'type',
            'submit',
        )
    })
})
