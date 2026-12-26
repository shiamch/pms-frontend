import { NotFoundMessage } from '@/components/public/NotFoundMessage'

/** Shown for an unknown or unpublished post. */
const PostNotFound = () => (
    <NotFoundMessage title="লেখাটা পাওয়া যায়নি" href="/blog" back="সব লেখা দেখুন" />
)

export default PostNotFound
