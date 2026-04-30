export interface Teacher {
    id: number;
    name: string;
}

export interface Subject {
    id: number;
    name: string;
    hoursPerWeek: number;
}

export interface Room {
    id: number;
    name: string;
}

export interface Slot {
    day: string;
    timeSlot: string;
    roomId: number;
    subjectId: number;
    teacherId: number;
}

export class Chromosome {
    slots: Slot[] = [];
    fitness: number = 0;
    // Cache the hash key to avoid re-stringifying on every access
    private _dirty = true;

    constructor(slots: Slot[] = []) {
        this.slots = slots;
    }

    /**
     * Single-pass O(S) fitness: merge occupancy checks AND subject-count
     * tracking into ONE forEach so we never scan the array more than once.
     */
    calculateFitness(subjects: Subject[], _teachers: Teacher[], _rooms: Room[]): number {
        let penalty = 0;
        let score   = 0;

        // Both occupancy maps AND subject counts in a single pass
        const teacherOccupancy: Record<string, boolean> = {};
        const roomOccupancy:    Record<string, boolean> = {};
        const subjectCounts:    Record<number, number>  = {};
        const teacherSubjects:  Record<number, Set<number>> = {};

        for (const slot of this.slots) {
            // --- clash detection (O(1) hash lookup) ---
            const tKey = `${slot.day}|${slot.timeSlot}|${slot.teacherId}`;
            const rKey = `${slot.day}|${slot.timeSlot}|${slot.roomId}`;

            if (teacherOccupancy[tKey]) {
                penalty += 100;
            } else {
                teacherOccupancy[tKey] = true;
            }

            if (roomOccupancy[rKey]) {
                penalty += 100;
            } else {
                roomOccupancy[rKey] = true;
            }

            // --- subject-hour counting ---
            subjectCounts[slot.subjectId] = (subjectCounts[slot.subjectId] ?? 0) + 1;

            // --- teacher subject tracking ---
            if (!teacherSubjects[slot.teacherId]) {
                teacherSubjects[slot.teacherId] = new Set<number>();
            }
            teacherSubjects[slot.teacherId].add(slot.subjectId);
        }

        // --- teacher subject limit penalty ---
        for (const teacherId in teacherSubjects) {
            const uniqueSubjects = teacherSubjects[teacherId].size;
            if (uniqueSubjects > 2) {
                penalty += (uniqueSubjects - 2) * 100;
            }
        }

        // --- hour-satisfaction scoring ---
        for (const sub of subjects) {
            const count = subjectCounts[sub.id] ?? 0;
            if (count === sub.hoursPerWeek) {
                score += 50;
            } else {
                penalty += Math.abs(count - sub.hoursPerWeek) * 20;
            }
        }

        this.fitness = score - penalty;
        this._dirty  = false;
        return this.fitness;
    }
}
