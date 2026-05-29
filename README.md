# ⛰️ FlowDesk

> **Your meetings work. Now make them matter.**
> 
> FlowDesk is an AI-powered workspace tool for IT teams and corporate engineers. It eliminates administrative overhead by auto-joining meetings, writing reports, creating tickets, and generating status updates so your team can focus on shipping, not documenting.

---

## ✨ Features Implemented

1. **Pixel-Perfect Landing Page**
   - Fully responsive, dark-theme UI matching the original design.
   - Glowing gradients, interactive components, and polished typography.
2. **Interactive Workspace Dashboard**
   - Server-side rendered dashboard pulling real-time stats from the database.
   - Tracks total meetings, action items, hours saved, and open tickets.
3. **Meeting-to-Action AI Agent (Simulator)**
   - Takes a raw meeting transcript and uses AI to extract a summary, action items, and Jira-style tickets.
   - Automatically saves these artifacts to the database and links them to the user.
4. **Weekly Impact Reporter**
   - Aggregates an engineer's database activity (completed tickets, attended meetings, resolved action items) over the last 7 days.
   - Uses AI to draft a formatted, professional Markdown impact report for managers and skip-levels.
5. **Standup Generator (1 Input ➔ 7 Outputs)**
   - Takes rough developer notes and blockers.
   - Uses AI to spin up 7 distinct updates (Slack standup, Manager update, Client-safe message, Jira comment, Public delay message, Escalation, QA handoff).

---

## 🛠️ Tech Stack

- **Framework:** [Next.js 15+](https://nextjs.org/) (App Router, Server Actions)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) + `@tailwindcss/typography`
- **Database ORM:** [Prisma](https://www.prisma.io/)
- **Database:** SQLite (Local Dev) -> *Easily swappable to PostgreSQL*
- **AI Integration:** [Vercel AI SDK](https://sdk.vercel.ai/) (`@ai-sdk/openai`)
- **Icons:** [Lucide React](https://lucide.dev/)

---

## 🚀 Getting Started (Local Development)

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v20 or higher is recommended).

### 1. Install Dependencies
Navigate into the `flowdesk` directory and install the packages:
```bash
cd flowdesk
npm install
```

### 2. Setup the Database
FlowDesk uses a local SQLite database for easy setup. Run the following commands to initialize your schema and seed it with dummy data (Alex Chen's workspace):
```bash
# Generate the Prisma Client
npx prisma generate

# Create the local dev.db file and apply the schema
npx prisma db push

# Seed the database with initial users, meetings, and tickets
npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts
```

### 3. Start the Application
Run the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to see the result.
eporter tool.

---
