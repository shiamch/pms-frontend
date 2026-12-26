/** How many of a course's published lessons are completed. Never above 100%. */
export const progressOf = (lessonIds: number[], completed: Set<number>) => {
    const total = lessonIds.length
    const done = lessonIds.filter((id) => completed.has(id)).length
    // Rounded down, so 100% always means every lesson.
    const percent = total === 0 ? 0 : Math.floor((done / total) * 100)
    return { done, total, percent }
}
