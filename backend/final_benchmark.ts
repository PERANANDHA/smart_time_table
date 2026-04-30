import { GeneticAlgorithm } from './src/algorithm/genetic';
import { Subject, Teacher, Room } from './src/algorithm/types';

function makeTeachers(n: number): Teacher[] {
    return Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `T${i + 1}` }));
}
function makeSubjects(n: number, hrs: number): Subject[] {
    return Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `S${i + 1}`, hoursPerWeek: hrs }));
}
function makeRooms(n: number): Room[] {
    return Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `R${i + 1}` }));
}

const scenarios: { label: string; t: number; s: number; r: number; hrs: number }[] = [
    { label: 'Loop 1 – Small       (3T 3S 1R)', t: 3, s: 3, r: 1, hrs: 4 },
    { label: 'Loop 2 – Standard    (5T 5S 2R)', t: 5, s: 5, r: 2, hrs: 4 },
    { label: 'Loop 3 – Requested   (7T 7S 2R)', t: 7, s: 7, r: 2, hrs: 4 },
    { label: 'Loop 4 – Dense       (5T 8S 2R)', t: 5, s: 8, r: 2, hrs: 3 },
    { label: 'Loop 5 – High-Cap   (10T10S 4R)', t: 10, s: 10, r: 4, hrs: 4 },
    { label: 'Loop 6 – Overloaded  (7T10S 2R)', t: 7, s: 10, r: 2, hrs: 4 },
    { label: 'Loop 7 – Max-Load   (12T12S 3R)', t: 12, s: 12, r: 3, hrs: 5 },
];

async function main() {
    console.log('\n====================================================');
    console.log('   FINAL 7-LOOP TIME COMPLEXITY BENCHMARK REPORT   ');
    console.log('====================================================');
    console.log('Scenario                              | T  | S  | R | Slots | Fitness | Time (ms)');
    console.log('--------------------------------------|----|----|---|-------|---------|----------');

    for (const sc of scenarios) {
        const teachers = makeTeachers(sc.t);
        const subjects  = makeSubjects(sc.s, sc.hrs);
        const rooms     = makeRooms(sc.r);

        const t1  = performance.now();
        const ga  = new GeneticAlgorithm(teachers, subjects, rooms);
        const best = ga.run();
        const t2  = performance.now();

        const ms = (t2 - t1).toFixed(2);
        const maxFit = sc.s * 50;

        console.log(
            `${sc.label.padEnd(38)}| ${String(sc.t).padEnd(3)}| ${String(sc.s).padEnd(3)}| ${String(sc.r).padEnd(2)}| ` +
            `${String(best.slots.length).padEnd(6)}| ${String(best.fitness).padEnd(8)}| ${ms} ms` +
            (best.fitness >= maxFit ? ' ✓ PERFECT' : '')
        );
    }
    console.log('====================================================\n');
}

main().catch(console.error);
