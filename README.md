# LiveSkill

The website for employees and companies: employees send proof from their work, a colleague who already has the level confirms it, and the company sees who can do what, where the gaps are and which certificates expire. Greek and English, on phones and computers.

## Try it on your own computer

You need [Node.js](https://nodejs.org) 20 or newer. In a terminal, inside this folder:

```
npm install
npm start
```

Open http://localhost:3000. Everything you enter is saved in the `data` folder. To start over, stop the website and delete that folder.

Emails are not sent yet, so invitations are links that you copy.

## Put it online

`render.yaml` uses Render's free plan, which is for trying LiveSkill and not for a real company. From Render's documentation on 26 December 2026:

- The website sleeps after 15 minutes without visits. The next visit takes about a minute, and no reminders go out while it sleeps.
- The database is on Supabase's free plan: 500 MB with the photos in it, and it pauses after a week without use.
- There are no automatic copies of the data.

For real use, change the `plan` line in `render.yaml` to `0.5c-512mb` ($7 a month) and use a paid database with copies, for example Supabase Pro (from $25 a month).

1. **GitHub.** Create a repository called `liveskill` and put these files in it. Passwords and keys never go in it, only in Render.
2. **Render.** At https://render.com choose New, then Blueprint, and pick the repository. First create a Supabase project in Frankfurt and copy its address from Connect, Session pooler, with the database password in it. Render reads `render.yaml` and creates the website in Frankfurt. It asks for that address (`DATABASE_URL`), your email (`OPERATOR_EMAILS`) and makes a random code that a company needs to sign up (`SIGNUP_CODE`), which you read or change under Environment.
3. **First visit.** Open the address that Render shows, create your own company with the code, and look at `/app/admin`, which only you see.
4. **Domain.** In Render, under the website's Settings, add your domain. Then set `APP_URL` to it, for example `https://liveskill.gr`. Do this before you connect Slack or Teams, because they keep the address.
5. **Email.** At https://resend.com add the same domain, wait until it is confirmed, and make a key. In Render, under Environment, fill in `RESEND_API_KEY` and `MAIL_FROM`.
6. **Your details.** Fill in `LEGAL_NAME`, `LEGAL_ADDRESS` and `LEGAL_EMAIL`. They appear on the privacy page, the terms and the data agreement.
7. **Lawyer.** Those three pages describe what the website really does, but they are drafts. After a lawyer has read them, change the text in `src/legal.js` if needed and set `LEGAL_CHECKED=1`. Until then they say "Draft" at the top. Do this before a real company puts staff in.

Another host works too, as long as it runs Node.js and gives a Postgres database. With Supabase as the database, use the "Session pooler" address (port 5432).

## Who can sign up

Anyone can create an account. While `SIGNUP_CODE` is filled in, a new company without the code can look around, but it adds its people only after you activate it at `/app/admin`. A link with the code in it, `/signup?code=THE-CODE`, activates at once. When the legal pages are ready, empty `SIGNUP_CODE` to let every company start by itself.

Every setting is explained in `.env.example`.

## Optional extras

| What | How |
|---|---|
| AI for the suggestions and the coach | Set `ANTHROPIC_API_KEY`, or `OPENAI_API_KEY` together with `AI_MODEL`. Set a monthly spending limit where you make the key. Without a key, built-in rules write the suggestions, and the coach's ready questions still work. `/app/admin` shows whether it is on. |
| Continue with Google | In Google Cloud, make an OAuth client of type "Web application" with the redirect address `https://your-address/auth/google/back`, then fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. |
| Slack | Create the app from `docs/slack-app.yaml`, then fill in `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET` and `SLACK_SIGNING_SECRET`. To let other companies install it, switch on Public Distribution in Slack. Each company then connects from its Settings. |
| Microsoft Teams | Nothing to set here. Microsoft asks each company for its own bot, and the steps are in the website under Settings. One shared bot becomes possible once the app is in the Teams store. |
| GitHub and Jira | Nothing to set. An employee pastes the address of a pull request or a ticket. |
| Phone notifications | Nothing to set. Each person turns them on under Account. On iPhone the website has to be added to the home screen first. |

## Who sees what

These rules live in the database itself (`src/migrations/001-start.sql`), not only in the code of the website, and the tests try to break them.

- A company never reads another company's data.
- Everyone has one person above them (`members.lead_id`), up to the employer who created the company. A person sees the confirmed skills, goals and certificates of the people below them, and of nobody else. Upwards they get a name and a job title, sideways nothing.
- The employer sees everyone and is the only one who adds, moves and removes people and changes the company. The employer can give a partner or HR person the same access (`members.manager`), except to the employer's own record.
- Nobody above sees the coach, the streaks, what was suggested to someone, their own plan, or a proof that was not confirmed.
- A proof can be sent by name to someone above. Otherwise it goes to whoever has the level, and the sender is not told who they are.
- The company's plan is seen by the employer.
- All of this is in `src/migrations/007-hierarchy.sql`, as row rules of the database, and is tested in `test/10-hierarchy.test.js`.
- A waiting proof is seen by its sender and by the colleague who can confirm it.
- Nobody confirms their own proof, and nobody confirms a level they do not have.

## Copies of the data

Supabase's free plan makes no automatic copies; its paid plan does. Each company can download everything it sees from its Settings, and each employee from their Account.

## Tests

`npm test` starts the real website with an empty database and stand-ins for Resend, Slack, Microsoft, GitHub and the AI service. To run the same tests on a real Postgres, set `TEST_DATABASE_URL`. Use an empty database for that, because the tests delete what LiveSkill stored in it.

## Where things are

| Folder or file | What it holds |
|---|---|
| `server.js` | Starts everything |
| `src/` | The server: accounts, company, proofs, coach, messages, Slack, Teams, public and legal pages |
| `src/migrations/` | The database. For a change later, add a file `002-….sql`; it runs once at the next start |
| `public/js/` | The pages: `me.js` for employees, `co.js` for companies, `person.js` for one person, `ideas.js` for the suggestions and the plan, `import.js` for the Excel import, `tour.js` for the tour, `forms.js` for the dialogs, `gate.js` for signing in |
| `public/js/content.js` | The ready skill lists, tasks and courses |
| `test/` | The tests |

## Not included

Payments. There is no price on the website, and a charge is agreed in writing with each company.

## The app's pages

`public/js/dash.js` draws the two dashboards (`/app/today` for the employee, `/app/home` for the company) and the calendar (`/app/calendar`, `/app/dates`). Each box has a name in `MY` or `CO_`; people move and hide boxes with "Customise", and the choice is saved with their account. The company side must never show the coach, a streak or a proof that was not confirmed.

## Calendar links and recovery codes

`src/calendar.js` gives each person a private address (`/cal/....ics`) that Google Calendar, Outlook or Apple Calendar reads: open goals, team goals, certificate dates and the steps of their plan. Whoever has people below can also have one for them. Only a fingerprint of the address is stored, and it stops when the person leaves, has nobody below any more, or makes a new one.

A recovery code (Account page) lets someone back in at `/recover` without email. It works once.

## One person's page

Every name on the company side opens `/app/person/<id>`: skills, open and finished goals, certificates, what was confirmed and by whom, and the jobs that stop when this person is away. It says at the bottom what the manager does not see. The employee can open the same page about themselves at `/app/seen`, "What those above you see". Both are drawn by `facts` in `public/js/person.js`, so they cannot differ.

## Suggestions and the plan

`/app/ideas` (employee) and `/app/advice` (company) are the same page: a field, the skills and the steps that come back, and a plan with dates that they go into. Each dashboard has a smaller version of it.

- `public/js/suggest.js` holds the rules. They run in the browser, so what someone writes is not sent anywhere. They know the words that people use for each skill, what usually goes with a wish such as "I want to become a project manager", and skills that a company of that kind often lacks. Add wishes in `WANTS` and skills in `MORE`.
- `src/suggest.js` asks the AI, when it is switched on. An employee agrees first, and their names are taken out (`src/hide.js`). For the company it sends only what the manager wrote, the plan and numbers per skill. The answer comes back as data and every part of it is checked: unknown skills and courses are dropped, and levels follow the person's record. If the AI fails, the rules answer.
- The page always says whether AI wrote the suggestions. The last answer of the AI is kept until the person deletes it or asks again.
- An employee can suggest a skill that is not on the company's list. It appears in the company's plan with their name.
- `src/ai.js` makes the calls, with the daily limits `AI_PER_PERSON_A_DAY` and `AI_TOTAL_A_DAY`.
- **Research.** Before the AI suggests anything, `research` in `src/ai.js` lets it search the web (up to 3 searches), and the page links the pages it used. The search gets the sector, the job title and what the person wrote, without names, and nothing else from their record. This needs `ANTHROPIC_API_KEY`. Anthropic bills searches apart from the words: $10 per 1,000 in December 2026, so up to 3 cents each time. At most `AI_RESEARCH_A_DAY` answers a day do it; after that, or if a search fails, the AI answers without it and the page says so. What it finds about a sector or a skill is kept for 30 days in `lookups`, without who asked, so the same search is not paid for twice.

## Files

Photos and PDFs are kept in the database. A company may use `FILES_MB_PER_COMPANY` (100), and everyone together `FILES_MB_TOTAL` (300), because Supabase's free database holds 500 MB. Raise both on a paid plan.

## When nobody can confirm yet

- Every ready skill has its own names for levels 1, 2 and 3 (`public/js/levelnames.js`), and the employer can write others (`skills.levels`). The meaning never changes: with help, without help, can teach it. A skill of their own starts from Beginner, Skilled, Expert.
- A proof can be sent before anyone has the level. It waits, and the managers are told to enter the starting levels.
- If nobody in the company has the level, the sender can make a link for someone outside (`src/vouch.js`, page `/v/…`). It shows that one proof, works for 14 days and one answer, and the record always says "outside the company". The database accepts such a confirmation only from the server.

## Sectors and skills of their own

- The ready sectors are in `TYPES` in `public/js/content.js` and `public/js/sectors.js`. A new one also goes in the check on `companies.type`, in a migration. Three of them have an invented team to try (`DEMOS`).
- Under "More…" a company writes its sector in its own words. It is kept in `companies.sector`, and `nearest` picks the ready list to start from. With AI on, "Research and suggest" on the skill list page proposes skills and certificates for that sector (`src/adapt.js`). The manager picks which ones go in.
- A new skill can be a ready one of any sector or one in their own words. With AI on, "Fill in with AI" looks it up and proposes a good proof, a safety rule and practice for levels 1 and 2. Without AI, the manager fills them in, or leaves them empty and LiveSkill makes the practice from the good proof.
- An employee finds "More…" in a new goal and suggests a skill to the manager.

The example team that opens first, and the first sector at sign-up, is the first one in `TYPES` in `public/js/content.js`.

## Import from Excel

`/app/import` brings in people, certificates and starting levels from a spreadsheet that the company already has (.xlsx or .csv).

- `public/js/xlsx.js` reads the file in the browser. The file itself is never sent.
- `public/js/columns.js` works out what each column holds and compares it with what LiveSkill already has. The manager can correct a column and untick a person before anything is saved. Columns such as tax numbers and birth dates are left out.
- `src/import.js` saves the approved rows all together, or none of them if one is wrong. Uploading the same file twice changes nothing. A later expiry date renews the certificate with the same name; an earlier one is ignored. A level that was confirmed with a proof is never lowered.
- `src/template.js` writes the file behind "Download the template". It already holds the company's team and skills.

Limits: 300 people in a company, 5,000 rows, 15 MB. An old .xls or a file with a password has to be saved as .xlsx first.

## The tour

`public/js/tour.js` shows the main parts of a dashboard, one at a time. It opens by itself the first time and is remembered with the account. "Tour" on the Account page starts it again.
