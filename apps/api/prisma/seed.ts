import { ActivityType, LeadStatus, MessageRole, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ADMIN_EMAIL = "admin@leadagent.dev";
const AGENT_EMAIL = "agent@leadagent.dev";
const ADMIN_PASSWORD = "Admin@12345";
const AGENT_PASSWORD = "Agent@12345";

const firstNames = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan",
  "Krishna", "Ishaan", "Rohan", "Kabir", "Ananya", "Diya", "Isha", "Kavya",
  "Meera", "Neha", "Priya", "Riya", "Sneha", "Tara", "Ananya", "Pooja",
  "Nikhil", "Rahul", "Sanya", "Kiran", "Devika", "Manish",
];

const lastNames = [
  "Sharma", "Verma", "Patel", "Mehta", "Joshi", "Kulkarni", "Reddy", "Iyer",
  "Nair", "Gupta", "Singh", "Desai", "Chavan", "More", "Hegde", "Rao",
];

const locations = [
  "Baner, Pune", "Kothrud, Pune", "Koregaon Park, Pune", "Wakad, Pune",
  "Hinjewadi, Pune", "Andheri West, Mumbai", "Bandra, Mumbai", "Powai, Mumbai",
  "Whitefield, Bengaluru", "Indiranagar, Bengaluru", "Sarjapur Road, Bengaluru",
];

const propertyTypes = ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "Villa", "Penthouse"];
const sources = ["Website", "Facebook Ads", "Google Ads", "Referral", "Walk-in", "JustDial"];
const statuses = Object.values(LeadStatus);
const notes = [
  "Interested in a quick site visit this weekend.",
  "Budget slightly flexible for a corner unit.",
  "Prefers north-facing homes with a balcony.",
  "Follow-up after the loan sanction letter.",
  "Requested a floor plan and price breakup.",
  "Referred by an existing customer; high intent.",
  "Looking to upgrade from a 2 BHK in the same locality.",
];

/** Small deterministic PRNG so repeated seeds produce the same demo data. */
let seedValue = 42;
function random(): number {
  seedValue = (seedValue * 1664525 + 1013904223) % 4294967296;
  return seedValue / 4294967296;
}
function pick<T>(items: readonly T[]): T {
  return items[Math.floor(random() * items.length)]!;
}

async function main(): Promise<void> {
  const passwordHashAdmin = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const passwordHashAgent = await bcrypt.hash(AGENT_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { name: "Asha Menon", role: Role.ADMIN },
    create: {
      name: "Asha Menon",
      email: ADMIN_EMAIL,
      passwordHash: passwordHashAdmin,
      role: Role.ADMIN,
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: AGENT_EMAIL },
    update: { name: "Rohan Desai", role: Role.AGENT },
    create: {
      name: "Rohan Desai",
      email: AGENT_EMAIL,
      passwordHash: passwordHashAgent,
      role: Role.AGENT,
    },
  });

  const existingLeads = await prisma.lead.count();
  if (existingLeads === 0) {
    for (let index = 0; index < 30; index += 1) {
      const name = `${pick(firstNames)} ${pick(lastNames)}`;
      const status = pick(statuses);
      const assignee = index % 3 === 0 ? admin : agent;
      const budget = BigInt(3_500_000 + Math.floor(random() * 30) * 500_000);

      const lead = await prisma.lead.create({
        data: {
          name,
          email: `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
          phone: `9${String(100000000 + Math.floor(random() * 899999999)).slice(0, 9)}`,
          source: pick(sources),
          propertyType: pick(propertyTypes),
          budget,
          location: pick(locations),
          status,
          notes: pick(notes),
          assignedToId: assignee.id,
          createdById: admin.id,
        },
      });

      await prisma.leadActivity.create({
        data: {
          leadId: lead.id,
          userId: admin.id,
          type: ActivityType.NOTE,
          metadata: { note: lead.notes, source: "seed" },
        },
      });

      if (status !== LeadStatus.NEW) {
        await prisma.leadActivity.create({
          data: {
            leadId: lead.id,
            userId: agent.id,
            type: ActivityType.STATUS_CHANGE,
            metadata: { from: "NEW", to: status, source: "seed" },
          },
        });
      }
    }
    console.log("Created 30 demo leads");
  } else {
    console.log(`Skipped lead seeding; ${existingLeads} leads already exist`);
  }

  const existingConversations = await prisma.conversation.count();
  if (existingConversations === 0) {
    const conversation = await prisma.conversation.create({
      data: {
        userId: admin.id,
        title: "Welcome to your sales assistant",
      },
    });
    await prisma.message.createMany({
      data: [
        {
          conversationId: conversation.id,
          role: MessageRole.user,
          content: "How many leads are in negotiation?",
        },
        {
          conversationId: conversation.id,
          role: MessageRole.assistant,
          content:
            "I'll check the pipeline for you. Ask me anything about your leads once the agent is enabled.",
        },
      ],
    });
    console.log("Created a sample conversation");
  }

  console.log("Seed complete");
  console.table([
    { role: "ADMIN", email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    { role: "AGENT", email: AGENT_EMAIL, password: AGENT_PASSWORD },
  ]);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
