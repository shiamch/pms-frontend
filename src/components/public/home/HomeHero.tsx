import { Container } from '../Container'
import { SearchForm } from '../SearchForm'

/** What the site is for, and a search for courses. */
export const HomeHero = () => (
    <div className="bg-tint">
        <Container className="flex flex-col items-center gap-5 py-14 text-center lg:py-19">
            <h1 className="text-[2.375rem] leading-tight font-bold lg:text-6xl lg:leading-tight">
                আজ কী শিখতে চান?
            </h1>
            <p className="max-w-[34em] text-xl text-soft">
                বাংলায় programming-এর ফ্রি course। পড়া শুরু করতে account লাগে না।
            </p>
            <div className="w-full max-w-[680px]">
                <SearchForm
                    action="/courses"
                    label="Course খুঁজুন"
                    placeholder="যেমন: JavaScript"
                />
            </div>
        </Container>
    </div>
)
