# AI Lead Finders — Lead Request Portal

Static lead-order form for realtors (moved from Replit to Vercel, Dec 2026).

- `index.html` — the whole app (HTML + CSS + JS, no build step)
- Submissions POST to FormSubmit → aileadfinders@gmail.com
- Hosting: Vercel (team `aileadfinders`), framework preset **Other**, no build command
- Every push to `main` auto-deploys

## Get Started page (sales + upsell flow)

- `get-started.html` -> https://ai-realtor-leads.vercel.app/get-started
- Four screens in one file: start ($300 setup), offer ($197), lite ($79), done ($250/month + setup call)
- Add Square and calendar links in the `CONFIG` block at the top of the file
- Click through without links: add `?preview=1`

## Homepage animation (`brain-flow.js`)
The aileadfinders.com homepage loads this file from its Footer Tracking code:
`<script src="https://ai-realtor-leads.vercel.app/brain-flow.js" defer></script>`
Edit this file to change the animation. Delete that line on the site to remove it.

## Property research (`property-research/`)
- https://ai-realtor-leads.vercel.app/property-research
- Address bar looks up any New Jersey lot in the state parcel file; the city search covers Elizabeth lots saved in `parcels.csv`.
- Plan layouts, costs and formulas are in `model.js`. Hidden from search engines (`noindex`), but anyone with the link can open it.

## Daily adjuster exam (`exam/`)
- https://ai-realtor-leads.vercel.app/exam (each person has a personal `?p=` code in their email link)
- 10 new questions a day, plus up to 2 missed ones. Questions are in `exam/questions.js`. Hidden from search engines (`noindex`).
- Finishing posts the score to the Zapier workflow "NJ Adjuster Exam - Save Score" (Google Sheet). A second workflow emails the link at 8:05 AM and flags anyone late for a GoHighLevel text at 2:05 PM.

## Website review reply page (`website-review.html`)
- Businesses pick one of three website designs or ask a question, and can agree to texts (box starts unticked).
- Not live yet: `WEBHOOK` is empty, so it saves nothing and shows the email and phone number instead. Hidden from search engines (`noindex`).
- To turn it on, paste a new GoHighLevel webhook URL. Don't reuse the Lead Request Portal webhook, which sends its own auto-replies.
