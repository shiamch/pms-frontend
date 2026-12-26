/** Friendly message shown when the backend can't be reached. */
export const LoadError = ({
    message = 'লেখাগুলো এখন আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।',
}) => (
    <p role="alert" className="rounded-lg bg-warn-soft px-4 py-3 text-warn">
        {message}
    </p>
)
