import Link from 'next/link'

/** Shown for an unknown or unpublished course. */
const CourseNotFound = () => (
    <div className="py-12 text-center">
        <h1 className="text-2xl font-bold">Course not found</h1>
        <p className="mt-2 text-neutral-600">It may have been moved or unpublished.</p>
        <Link href="/courses" className="mt-6 inline-block font-medium hover:underline">
            ← Back to courses
        </Link>
    </div>
)

export default CourseNotFound
