import { run } from 'node:test';
import { spec } from 'node:test/reporters';

const results = run({ globPatterns: ['tests/**/*.test.js', 'src/**/*.test.js'] });
let executed = 0;

results.on('test:summary', ({ file, counts, success }) => {
  if (file) {
    executed += counts.passed + counts.failed;
  } else if (!success) {
    process.exitCode = 1;
  } else if (executed === 0) {
    console.error('No active Node tests ran. Create a *.test.js file in tests/ or src/.');
    process.exitCode = 1;
  }
});

results.compose(spec).pipe(process.stdout);
