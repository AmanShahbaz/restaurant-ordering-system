// System Usability Scale (SUS) calculator for the UAT questionnaire.
//
//   node scripts/sus-score.mjs docs/uat/responses.csv
//
// The CSV has one row per participant:
//   participant,role,q1,...,q10,q11,...,q15   (answers 1–5)
// SUS (Brooke, 1996): odd questions score (answer − 1), even questions score
// (5 − answer); the total × 2.5 gives 0–100. Q11–Q15 are averaged as they are.
import fs from 'node:fs';

export function susScore(answers) {
  if (answers.length !== 10 || answers.some((a) => !Number.isInteger(a) || a < 1 || a > 5)) {
    throw new Error('SUS needs 10 answers from 1 to 5');
  }
  const total = answers.reduce((sum, a, i) => sum + (i % 2 === 0 ? a - 1 : 5 - a), 0);
  return total * 2.5;
}

function grade(score) {
  if (score >= 80.3) return 'excellent';
  if (score >= 68) return 'above average';
  if (score >= 51) return 'below average';
  return 'poor';
}

const file = process.argv[2];
if (file) {
  const [header, ...rows] = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const columns = header.split(',');
  const people = rows.filter((r) => r.trim()).map((r) => Object.fromEntries(r.split(',').map((v, i) => [columns[i], v.trim()])));
  if (people.length === 0) {
    console.log('No responses yet. Add one row per participant to', file);
    process.exit(0);
  }

  const scores = people.map((p) => {
    const sus = susScore(Array.from({ length: 10 }, (_, i) => Number(p[`q${i + 1}`])));
    console.log(`${p.participant.padEnd(4)} ${(p.role || '').padEnd(9)} SUS ${sus.toFixed(1).padStart(5)}  (${grade(sus)})`);
    return sus;
  });
  const average = scores.reduce((a, b) => a + b, 0) / scores.length;
  console.log(`\nParticipants: ${people.length}`);
  console.log(`Average SUS: ${average.toFixed(1)} (${grade(average)}); lowest ${Math.min(...scores)}, highest ${Math.max(...scores)}`);

  for (let q = 11; q <= 15; q++) {
    const answers = people.map((p) => Number(p[`q${q}`])).filter((n) => n >= 1 && n <= 5);
    if (answers.length) console.log(`Q${q} average: ${(answers.reduce((a, b) => a + b, 0) / answers.length).toFixed(1)} / 5`);
  }
}
