export {};
/** تطبيق الشفاء الذاتي على قاعدة Neon (أو أي قاعدة في DATABASE_URL) */
async function main() {
  const { ensureSchema } = await import("../src/lib/ensure-schema");
  await ensureSchema();
  console.log("✓ ensureSchema طُبّق على قاعدة", new URL(process.env.DATABASE_URL ?? "").host);
}
void main().then(() => process.exit(0));
