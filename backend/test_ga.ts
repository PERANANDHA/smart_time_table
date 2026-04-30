import { GeneticAlgorithm } from './src/algorithm/genetic';
import { Subject, Teacher, Room } from './src/algorithm/types';

const teachers: Teacher[] = Array.from({ length: 7 }, (_, i) => ({
    id: i + 1,
    name: `Teacher_${i + 1}`
}));

const rooms: Room[] = Array.from({ length: 2 }, (_, i) => ({
    id: i + 1,
    name: `Room_${i + 1}`
}));

const subjects: Subject[] = Array.from({ length: 7 }, (_, i) => ({
    id: i + 1,
    name: `Subject_${i + 1}`,
    hoursPerWeek: 4
}));

console.log(`\n=== GA BENCHMARK: 7 Teachers / 7 Subjects / 2 Rooms ===`);
console.log(`Total slots to schedule: ${subjects.reduce((s, sub) => s + sub.hoursPerWeek, 0)}`);
console.log(`Max achievable fitness: ${subjects.length * 50}\n`);

// Run 5 times to get a stable average
const runs = 5;
let totalTime = 0;
for (let r = 1; r <= runs; r++) {
    const start = performance.now();
    const ga = new GeneticAlgorithm(teachers, subjects, rooms);
    const schedule = ga.run();
    const elapsed = performance.now() - start;
    totalTime += elapsed;
    console.log(`Run ${r}: ${elapsed.toFixed(2)} ms  |  fitness=${schedule.fitness}  |  slots=${schedule.slots.length}`);
}

console.log(`\nAverage time: ${(totalTime / runs).toFixed(2)} ms`);
