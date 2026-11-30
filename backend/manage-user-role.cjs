const store = require("./registration-store.cjs");

async function main() {
  const [, , mobile, role] = process.argv;
  if (!mobile || !role) {
    throw new Error("Usage: node backend/manage-user-role.cjs <mobile> <role>");
  }

  await store.checkDatabase();
  const updated = await store.setUserRole(mobile, role);
  if (!updated) throw new Error("No account exists for that mobile number.");
  console.log(`Updated ${mobile} to role ${role}.`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => store.closeDatabase());
