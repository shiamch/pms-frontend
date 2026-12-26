type Param = string | string[] | undefined

/** The first value of a query parameter that may be repeated. */
export const firstParam = (value: Param) => (Array.isArray(value) ? value[0] : value)

/** A page number from the address, or 1 when it is not one. */
export const toPage = (value: Param) => {
    const n = Number(firstParam(value))
    return Number.isInteger(n) && n > 0 ? n : 1
}
