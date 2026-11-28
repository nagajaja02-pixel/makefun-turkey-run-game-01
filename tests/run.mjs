// Run each standalone suite and preserve a failing exit status while reporting every result.
const suites = ['hitbox', 'full-run', 'idle-loses', 'phase-e', 'phase-3', 'phase-4', 'phase-5'];
let failed = 0;

for (const suite of suites) {
  const filename = `${suite}.test.mjs`;
  try {
    await import(new URL(filename, import.meta.url));
    console.log(`PASS ${filename}`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${filename}`);
    console.error(error);
  }
}

process.exitCode = failed === 0 ? 0 : 1;
console.log(`${suites.length - failed}/${suites.length} test files passed`);
