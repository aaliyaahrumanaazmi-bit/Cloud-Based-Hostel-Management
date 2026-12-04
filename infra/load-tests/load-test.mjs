/**
 * Lightweight Node.js Load Test Script (Zero external dependencies)
 * Owner: Member 6 (Testing, Security & Documentation)
 *
 * Usage:
 *   node infra/load-tests/load-test.mjs http://localhost:5000/api/health 200 20
 */

const targetUrl = process.argv[2] || 'http://localhost:5000/api/health';
const totalRequests = Number(process.argv[3] || 100);
const concurrency = Number(process.argv[4] || 10);

async function runLoadTest() {
  console.log(`Starting load test: ${totalRequests} requests (concurrency=${concurrency}) -> ${targetUrl}`);

  let completed = 0;
  let succeeded = 0;
  let failed = 0;
  const latencies = [];
  const startAll = performance.now();

  async function worker() {
    while (true) {
      const idx = completed++;
      if (idx >= totalRequests) break;

      const t0 = performance.now();
      try {
        const res = await fetch(targetUrl);
        if (res.ok) succeeded++;
        else failed++;
      } catch {
        failed++;
      }
      latencies.push(performance.now() - t0);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const totalTimeMs = performance.now() - startAll;
  latencies.sort((a, b) => a - b);
  const avg = latencies.reduce((s, v) => s + v, 0) / (latencies.length || 1);
  const p95 = latencies[Math.floor(latencies.length * 0.95)] || 0;

  console.log('--- Load Test Summary ---');
  console.log(`Total Requests : ${totalRequests}`);
  console.log(`Succeeded      : ${succeeded}`);
  console.log(`Failed         : ${failed}`);
  console.log(`Total Duration : ${(totalTimeMs / 1000).toFixed(2)}s`);
  console.log(`Throughput     : ${((totalRequests / totalTimeMs) * 1000).toFixed(1)} req/sec`);
  console.log(`Avg Latency    : ${avg.toFixed(1)} ms`);
  console.log(`P95 Latency    : ${p95.toFixed(1)} ms`);
}

runLoadTest();
