/** A valid slug, as the backend checks it: letters or numbers joined by single dashes. */
export const SLUG_PATTERN = /^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u

/** Decodes a route param once. Returns it unchanged if it is not valid encoding. */
export const decodeSlug = (param: string) => {
    try {
        return decodeURIComponent(param)
    } catch {
        return param
    }
}
