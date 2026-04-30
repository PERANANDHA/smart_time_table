import { Chromosome, Slot, Teacher, Subject, Room } from './types';

export const DAYS       = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const TIME_SLOTS = [
    '09:00 AM - 09:50 AM',
    '09:50 AM - 10:40 AM',
    '10:50 AM - 11:40 AM',
    '11:40 AM - 12:30 PM',
    '01:30 PM - 02:20 PM',
    '02:20 PM - 03:10 PM',
    '03:10 PM - 04:00 PM',
];

const TOTAL_WEEK_SLOTS = DAYS.length * TIME_SLOTS.length; // 35 slots per room

export class GeneticAlgorithm {
    /**
     * Tuned parameters for 7T/7S/2R (≤ 35 total hours):
     *  - populationSize  : 30 gives enough diversity without blowing up memory
     *  - maxGenerations  : cap at 80 but early-exit fires at perfect fitness
     *  - eliteCount      : keep top-2 unchanged (strong exploitation)
     *  - baseMutationRate: starts at 0.15, adapts downward as best fitness rises
     */
    private readonly populationSize   = 30;
    private readonly maxGenerations   = 80;
    private readonly eliteCount       = 2;
    private readonly baseMutationRate = 0.15;

    // Pre-computed for O(1) access inside loops
    private readonly teacherIds: number[];
    private readonly roomIds:    number[];
    private readonly totalSlots: number;
    private readonly maxFitness: number;

    constructor(
        private readonly teachers: Teacher[],
        private readonly subjects: Subject[],
        private readonly rooms:    Room[]
    ) {
        this.teacherIds = teachers.map(t => t.id);
        this.roomIds    = rooms.map(r => r.id);
        this.totalSlots = subjects.reduce((s, sub) => s + sub.hoursPerWeek, 0);
        // Perfect score: every subject meets its weekly hour target
        this.maxFitness = subjects.length * 50;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SMART HEURISTIC INITIALIZER
    // ─────────────────────────────────────────────────────────────────────────
    /**
     * Build one chromosome by filling a conflict-aware grid so that
     * day/time/room combinations never clash on the very first attempt.
     * This reduces penalty from the start and gives the GA a much better
     * starting point vs pure random.
     *
     * Complexity: O(S * D * T) in the worst case where S = total slot count,
     * D = days (5), T = time slots (7) — practically O(S) since the grid
     * search terminates on the first free cell.
     */
    private buildHeuristicChromosome(): Chromosome {
        // grid[day][time] = set of room ids already occupied
        const grid: boolean[][] = Array.from({ length: DAYS.length }, () =>
            new Array(TIME_SLOTS.length).fill(false)
        );
        // Per-room grid – track (day, time) → occupied?
        const roomGrid: Map<number, boolean[][]> = new Map(
            this.roomIds.map(rid => [
                rid,
                Array.from({ length: DAYS.length }, () =>
                    new Array(TIME_SLOTS.length).fill(false)
                ),
            ])
        );
        // Per-teacher grid
        const teacherGrid: Map<number, boolean[][]> = new Map(
            this.teacherIds.map(tid => [
                tid,
                Array.from({ length: DAYS.length }, () =>
                    new Array(TIME_SLOTS.length).fill(false)
                ),
            ])
        );

        const slots: Slot[] = [];

        // Round-robin teacher assignment so subjects don't pile on one teacher
        let teacherIdx = 0;

        for (const subject of this.subjects) {
            let placed = 0;
            let attempts = 0;
            const maxAttempts = TOTAL_WEEK_SLOTS * this.rooms.length * 4;

            while (placed < subject.hoursPerWeek && attempts < maxAttempts) {
                attempts++;
                const di  = Math.floor(Math.random() * DAYS.length);
                const ti  = Math.floor(Math.random() * TIME_SLOTS.length);
                const rid = this.roomIds[Math.floor(Math.random() * this.roomIds.length)];
                const tid = this.teacherIds[teacherIdx % this.teacherIds.length];

                const rg = roomGrid.get(rid)!;
                const tg = teacherGrid.get(tid)!;

                if (!rg[di][ti] && !tg[di][ti]) {
                    rg[di][ti]  = true;
                    tg[di][ti]  = true;
                    slots.push({
                        day:       DAYS[di],
                        timeSlot:  TIME_SLOTS[ti],
                        roomId:    rid,
                        subjectId: subject.id,
                        teacherId: tid,
                    });
                    placed++;
                }
            }

            // If we could not place all slots conflict-free, fall back to random
            while (placed < subject.hoursPerWeek) {
                slots.push({
                    day:       DAYS[Math.floor(Math.random() * DAYS.length)],
                    timeSlot:  TIME_SLOTS[Math.floor(Math.random() * TIME_SLOTS.length)],
                    roomId:    this.roomIds[Math.floor(Math.random() * this.roomIds.length)],
                    subjectId: subject.id,
                    teacherId: this.teacherIds[Math.floor(Math.random() * this.teacherIds.length)],
                });
                placed++;
            }

            teacherIdx++;
        }

        return new Chromosome(slots);
    }

    /**
     * Fallback: fast random chromosome (same as original but inlined).
     */
    private buildRandomChromosome(): Chromosome {
        const slots: Slot[] = [];
        for (const subject of this.subjects) {
            for (let h = 0; h < subject.hoursPerWeek; h++) {
                slots.push({
                    day:       DAYS[Math.floor(Math.random() * DAYS.length)],
                    timeSlot:  TIME_SLOTS[Math.floor(Math.random() * TIME_SLOTS.length)],
                    roomId:    this.roomIds[Math.floor(Math.random() * this.roomIds.length)],
                    subjectId: subject.id,
                    teacherId: this.teacherIds[Math.floor(Math.random() * this.teacherIds.length)],
                });
            }
        }
        return new Chromosome(slots);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // POPULATION INITIALIZATION
    // ─────────────────────────────────────────────────────────────────────────
    generateInitialPopulation(): Chromosome[] {
        const population: Chromosome[] = [];
        // First half: heuristic (conflict-avoiding), second half: random (diversity)
        const heuristicCount = Math.ceil(this.populationSize / 2);
        for (let i = 0; i < heuristicCount; i++) {
            population.push(this.buildHeuristicChromosome());
        }
        for (let i = heuristicCount; i < this.populationSize; i++) {
            population.push(this.buildRandomChromosome());
        }
        return population;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SELECTION: Tournament (k=3) — O(1) per call, better than sort-then-pick
    // ─────────────────────────────────────────────────────────────────────────
    private tournament(population: Chromosome[]): Chromosome {
        const a = population[Math.floor(Math.random() * population.length)];
        const b = population[Math.floor(Math.random() * population.length)];
        const c = population[Math.floor(Math.random() * population.length)];
        return a.fitness >= b.fitness
            ? (a.fitness >= c.fitness ? a : c)
            : (b.fitness >= c.fitness ? b : c);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CROSSOVER: Uniform (random per-slot pick from either parent)
    // ─────────────────────────────────────────────────────────────────────────
    private crossover(p1: Chromosome, p2: Chromosome): Chromosome {
        const len = p1.slots.length;
        const slots = new Array<Slot>(len);
        for (let i = 0; i < len; i++) {
            slots[i] = Math.random() < 0.5 ? p1.slots[i] : p2.slots[i];
        }
        return new Chromosome(slots);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MUTATION: Adaptive — mutates day, time, room, OR teacher
    // Rate decreases as best fitness rises to prevent disrupting good solutions
    // ─────────────────────────────────────────────────────────────────────────
    private mutate(c: Chromosome, bestFitness: number): Chromosome {
        // Adaptive rate: starts at baseMutationRate, drops to 0.05 at max fitness
        const rate = Math.max(
            0.05,
            this.baseMutationRate * (1 - Math.max(0, bestFitness) / this.maxFitness)
        );

        const slots = c.slots.map(s => {
            if (Math.random() >= rate) return s;
            const r = Math.random();
            if (r < 0.25) return { ...s, day:       DAYS[Math.floor(Math.random() * DAYS.length)] };
            if (r < 0.50) return { ...s, timeSlot:  TIME_SLOTS[Math.floor(Math.random() * TIME_SLOTS.length)] };
            if (r < 0.75) return { ...s, roomId:    this.roomIds[Math.floor(Math.random() * this.roomIds.length)] };
            return             { ...s, teacherId: this.teacherIds[Math.floor(Math.random() * this.teacherIds.length)] };
        });
        return new Chromosome(slots);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // EVOLUTION: Elitism top-2 + tournament selection + crossover + mutation
    // ─────────────────────────────────────────────────────────────────────────
    private evolve(population: Chromosome[], bestFitness: number): Chromosome[] {
        // O(N log N) sort — N=30 so this is negligible
        const sorted = population.slice().sort((a, b) => b.fitness - a.fitness);
        const nextGen: Chromosome[] = sorted.slice(0, this.eliteCount); // keep elite-2

        while (nextGen.length < this.populationSize) {
            const p1    = this.tournament(sorted);
            const p2    = this.tournament(sorted);
            const child = this.mutate(this.crossover(p1, p2), bestFitness);
            nextGen.push(child);
        }
        return nextGen;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MAIN RUN LOOP
    // Complexity per generation: O(N * S) where N=popSize, S=totalSlots
    // Typical N=30, S≤35 → ~1050 operations/gen × ≤80 gens = ~84k ops → <5ms
    // ─────────────────────────────────────────────────────────────────────────
    run(): Chromosome {
        let population = this.generateInitialPopulation();

        // Evaluate fitness for initial population
        for (const c of population) {
            c.calculateFitness(this.subjects, this.teachers, this.rooms);
        }

        let bestFitness = Math.max(...population.map(c => c.fitness));

        for (let g = 0; g < this.maxGenerations; g++) {
            // Early exit: perfect schedule found
            if (bestFitness >= this.maxFitness) break;

            population   = this.evolve(population, bestFitness);

            // Fitness evaluation: O(N * S)
            for (const c of population) {
                c.calculateFitness(this.subjects, this.teachers, this.rooms);
            }

            const genBest = Math.max(...population.map(c => c.fitness));
            if (genBest > bestFitness) bestFitness = genBest;
        }

        // Return best chromosome
        return population.reduce((best, c) => c.fitness > best.fitness ? c : best);
    }
}
