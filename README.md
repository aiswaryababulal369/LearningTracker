# Partu

A personal study tracker, with a cat. Paste a markdown syllabus, get one topic per syllabus each day, mark it with one of five statuses, and keep notes that sync through Supabase.

React, Vite, TypeScript and Tailwind CSS in the browser; Supabase (Postgres and Auth) behind it. There is no server of your own to run. The design is in [LearningTrackerARCHITECTURE.md](LearningTrackerARCHITECTURE.md).

## Set it up

You need Node.js 22 or newer and a free [Supabase](https://supabase.com) account.

### 1. Create the database

1. In the Supabase dashboard, create a new project.
2. Open **SQL Editor**, paste all of [`supabase/migrations/20261214000000_init.sql`](supabase/migrations/20261214000000_init.sql) and run it once. It creates the tables, the row-level security policies and the import function.
3. Do the same with [`supabase/migrations/20261214200000_todo.sql`](supabase/migrations/20261214200000_todo.sql), which adds the to-do list. Until you do, the app shows you this SQL in place of the list.

### 2. Add your keys

1. In the project, open **Connect** and copy the project URL and the publishable key (`sb_publishable_...`). Keys are also listed under **Settings > API Keys**.
2. Copy `.env.example` to `.env.local` and fill in both values:

   ```
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

The publishable key is meant to be visible in a browser: row-level security is what protects your data. Never put the **secret** or **service_role** key in this file, because they bypass it.

### 3. Set the sign-in address

Under **Authentication > URL Configuration**, set the Site URL to `http://localhost:5173`. You add the live address after you deploy.

### 4. Run it

```
npm install
npm run dev
```

Open http://localhost:5173 and choose **Create an account**. Supabase emails you a link to confirm it.

Use the same email address as your Supabase account. Supabase's built-in email only delivers to members of your Supabase organization, and only about 2 messages an hour. To use another address, add the user by hand under **Authentication > Users**.

Then choose **Load the Core Java sample**, or **New** to paste your own.

### 5. Close the door behind you

Once your account works, open **Authentication > Sign In / Providers** and turn off **Allow new users to sign up**. Nobody else can then create an account in your project.

## Put it online with Vercel

1. From this folder, run `npx vercel` and follow the prompts, or push the folder to a GitHub repository and import it at vercel.com. Vercel detects Vite by itself.
2. In the Vercel project, under **Settings > Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Deploy again (`npx vercel --prod`). The values are built into the app, so a change only shows after a new deploy.
4. In Supabase, under **Authentication > URL Configuration**, set the Site URL to your Vercel address and add `http://localhost:5173` to the redirect URLs.

Supabase pauses free projects after about a week with too little activity and emails you first. If it happens, restore the project from the dashboard.

## Syllabus format

```markdown
# Core Java

> **Priority:** Critical\
> **Goal:** Build strong Java fundamentals.

## 1. Java Fundamentals

### Topics to Learn

- [ ] JDK, JRE and JVM

### Practical Exercises

- [ ] Compile and run a Java program from the terminal.
```

| Mark | Status |
|---|---|
| `[ ]` | Not started |
| `[~]` | Learning |
| `[P]` | Practicing |
| `[x]` | Completed |
| `[R]` | Needs revision |

Sections named "Interview ..." or "... Criteria" need no `###` heading. One paste can hold several syllabi, each starting with its own `#` title. The sample is in [`src/seed/core-java.md`](src/seed/core-java.md).

### Let an AI write one

The **New** page has a prompt for any subject and level. Copy it into an AI chat and paste the answer back, with or without the code block around it.

## Notes

Notes are formatted as you type and stored as markdown. Markdown shortcuts work too: `# ` for a heading, `- ` for a list, `[ ] ` for a checklist. There is no underline, because markdown cannot store it. Tab indents; press Esc and then Tab to leave the note.

## To-dos

The list on **Today** belongs to one day at a time. The week strip, or the calendar button, takes you to another day: a blue dot means something is left to do, green that all is done, red that the day passed with something unfinished. Those overdue to-dos also show up on today's list, where you can tick them or move them to today. To-dos are separate from your topics and do not change the streak or the percent covered.

## How it decides

**Topic of the day.** Each syllabus gets one pick a day, chosen in this order:

1. The last pick, if you left it at Not started, Learning or Practicing. It carries over until you mark it Completed or Needs revision.
2. The Needs-revision item that has waited longest. An item is due from the day after you mark it.
3. The next Not-started item, topics and exercises alike, in syllabus order.
4. Anything still at Learning or Practicing.

**Weekly revision.** A topic that has been Completed for 7 days moves to Needs revision by itself, once per topic. After you complete it again it stays completed. Repeating it every week would keep bringing back the same few topics and leave no days for new ones. Items you import as completed are left alone, and the automatic move does not count as studying.

**Percent covered** is Completed items out of all items. Learning, Practicing and Needs revision do not count, so the number dips when a topic comes back for revision.

**Streak** is the number of days in a row with at least one completion. It stays alive until the end of today. A status you set and undo on the same day counts for nothing.

**Days** follow the time zone of the device you are using.

**Saving.** Changes are kept on the device first and then sent to Supabase, so a dropped connection loses nothing and a note appears at the top only when something could not be sent yet. The page itself needs a connection to open. If you edit the same note on two devices at once, the last edit wins.

## Make it yours

The name in the greeting is in `src/lib/brand.ts`, the colors are at the top of `src/index.css`, and the cat is `src/components/Partu.tsx`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the app on this computer |
| `npm test` | Test the logic, and the real SQL and security policies in an in-process Postgres |
| `npm run build` | Type-check and build into `dist/` |

### Try it without a Supabase account

With Docker running, the Supabase CLI can run everything locally. The first start downloads a few GB.

```
npx supabase@3 start -x realtime,storage-api,imgproxy,studio,postgres-meta,edge-runtime,logflare,vector,supavisor
```

Put the `API_URL` and `PUBLISHABLE_KEY` it prints into `.env.local`, then run `npm run dev`. Emails land in http://127.0.0.1:54324. `npx supabase@3 stop` shuts it down.

## Where things are

| Path | Contents |
|---|---|
| `supabase/migrations/` | Tables, row-level security, import function |
| `src/lib/` | Syllabus parser, daily picker, weekly revision, progress, sync, export |
| `src/store/TrackerProvider.tsx` | Loads, caches and saves your data |
| `src/pages/`, `src/components/` | Screens and their parts |
| `tests/` | Logic and database tests |
