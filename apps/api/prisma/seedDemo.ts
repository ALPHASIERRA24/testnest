import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { runDemoSeed } from '../src/lib/demoSeed.js';

async function main() {
  const summary = await runDemoSeed(prisma);
  console.log('Seeded realistic Indian demo dataset:', summary);
}

main()
  .catch((err) => {
    console.error('Demo seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
