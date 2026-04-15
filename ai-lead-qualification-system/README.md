# AI Lead Qualification & Sales Automation

A complete lead capture and sales workflow app with React, Tailwind CSS, Node.js, Express, MongoDB, OpenAI scoring, email follow-ups, and Slack hot-lead alerts.

## Features

- Public lead capture form
- AI lead scoring with hot, warm, and cold labels
- Admin login and signup with JWT auth
- CRM-style dashboard with stage tracking
- Funnel analytics and score charts
- Email follow-up automation
- Slack notifications for hot leads
- Seeded sample admin and lead data

## Local setup

1. Copy `.env.example` values into `backend/.env` and `frontend/.env`
2. Run `npm install`
3. Run `npm run dev`

## Default admin

- Email: `admin@workflow-suite.dev`
- Password: `Admin@123`

## Notes

- If `OPENAI_API_KEY` is missing, the app falls back to rules-based scoring.
- If SMTP or Slack credentials are missing, outbound actions are logged to the backend console for demo use.
