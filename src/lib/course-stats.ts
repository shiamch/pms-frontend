import type { CourseSummary } from '@/types/course'
import { bnNumber } from './bangla'

/** Size of a course in words, like "৮টি lesson · ৫৭ মিনিট". */
export const courseStats = ({
    lessonCount,
    totalMinutes,
}: Pick<CourseSummary, 'lessonCount' | 'totalMinutes'>) =>
    lessonCount === 0
        ? 'Lesson শিগগির আসছে'
        : `${bnNumber(lessonCount)}টি lesson · ${bnNumber(totalMinutes)} মিনিট`
