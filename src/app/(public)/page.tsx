import { Suspense } from 'react'
import { Container } from '@/components/public/Container'
import { HomeCourses } from '@/components/public/home/HomeCourses'
import { HomeHero } from '@/components/public/home/HomeHero'
import { SignInBand } from '@/components/public/home/SignInBand'
import { getPublishedCourse, listPublishedCourses } from '@/lib/public-courses'

/** The course with its lessons when the site has only one, otherwise null. */
const loadFeatured = async (result: Awaited<ReturnType<typeof listPublishedCourses>>) => {
    if (result?.total !== 1 || !result.data[0]) return null
    const course = await getPublishedCourse(result.data[0].slug)
    return course === 'error' ? null : course
}

const Courses = async () => {
    const result = await listPublishedCourses({})
    return <HomeCourses result={result} featured={await loadFeatured(result)} />
}

/** `/`: what can be learned here, and the way into the first lesson. */
const HomePage = () => (
    <>
        <HomeHero />
        <Container className="py-12 lg:py-16">
            <h2 className="mb-6 text-[2rem] leading-snug font-bold">সব course</h2>
            <Suspense fallback={<p className="text-muted">Course আসছে…</p>}>
                <Courses />
            </Suspense>
        </Container>
        <SignInBand />
    </>
)

export default HomePage
