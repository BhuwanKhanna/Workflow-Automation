import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import OpenAI from "openai";
import { Admin, Lead } from "./models.js";

const stageWeight = {
  new: 10,
  contacted: 20,
  qualified: 35,
  proposal: 50,
  won: 75,
  lost: 0
};

// Rules-based scoring gives the dashboard useful behavior without blocking on external services.
const scoreLeadFallback = ({ budget, company, notes }) => {
  const normalizedBudget = Math.min(50, Math.round(Number(budget || 0) / 2000));
  const companyBonus = company ? 15 : 0;
  const noteBonus = (notes || "").toLowerCase().includes("urgent") ? 20 : 0;
  const scoreValue = Math.min(100, 25 + normalizedBudget + companyBonus + noteBonus);
  const scoreLabel = scoreValue >= 75 ? "hot" : scoreValue >= 50 ? "warm" : "cold";
  const summary =
    scoreLabel === "hot"
      ? "Budget strength and urgency indicators suggest immediate sales attention."
      : scoreLabel === "warm"
        ? "Lead shows intent but may need nurturing before a sales call."
        : "Lead is early-stage and likely better suited to low-touch follow-up.";

  return { scoreValue, scoreLabel, summary };
};

export const scoreLead = async (leadInput) => {
  if (!process.env.OPENAI_API_KEY) {
    return scoreLeadFallback(leadInput);
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content:
            "You score B2B sales leads. Return strict JSON with scoreValue, scoreLabel, and summary."
        },
        {
          role: "user",
          content: JSON.stringify(leadInput)
        }
      ]
    });

    const parsed = JSON.parse(response.output_text || "{}");
    return {
      scoreValue: Math.max(0, Math.min(100, Number(parsed.scoreValue) || 0)),
      scoreLabel: ["hot", "warm", "cold"].includes(parsed.scoreLabel) ? parsed.scoreLabel : "warm",
      summary: parsed.summary || "AI lead score calculated."
    };
  } catch (error) {
    return scoreLeadFallback(leadInput);
  }
};

const createTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

export const sendFollowUpEmail = async (lead) => {
  const transporter = createTransporter();
  const subject = `Thanks for your interest, ${lead.name}`;
  const text = `Hi ${lead.name},\n\nThanks for reaching out. Our team will review your requirements and follow up shortly.\n\nLead rating: ${lead.scoreLabel.toUpperCase()}`;

  if (!transporter) {
    console.log("[lead-followup-email]", lead.email, subject);
    return { delivered: false, mode: "console" };
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || "sales@workflow-suite.dev",
    to: lead.email,
    subject,
    text
  });

  return { delivered: true, mode: "smtp" };
};

export const notifySlack = async (lead) => {
  if (!process.env.SLACK_WEBHOOK_URL) {
    console.log("[slack-hot-lead]", lead.email, lead.company, lead.scoreValue);
    return { delivered: false, mode: "console" };
  }

  await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: `Hot lead alert: ${lead.name} from ${lead.company || "Unknown company"} scored ${lead.scoreValue}/100.`
    })
  });

  return { delivered: true, mode: "slack" };
};

export const seedLeadProject = async () => {
  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    const password = await bcrypt.hash("Admin@123", 10);
    await Admin.create({
      name: "Sales Admin",
      email: "admin@workflow-suite.dev",
      password
    });
  }

  const leadCount = await Lead.countDocuments();
  if (leadCount === 0) {
    await Lead.insertMany([
      {
        name: "Nisha Rao",
        email: "nisha@northstar.io",
        phone: "+91 98765 10101",
        company: "Northstar Labs",
        budget: 180000,
        scoreLabel: "hot",
        scoreValue: 89,
        status: "qualified",
        notes: "Requested quick demo and pricing comparison.",
        lastAction: "Slack notification sent"
      },
      {
        name: "Vikram Jain",
        email: "vikram@brightpath.co",
        phone: "+91 98765 20202",
        company: "BrightPath",
        budget: 70000,
        scoreLabel: "warm",
        scoreValue: 63,
        status: "contacted",
        notes: "Interested in quarterly billing.",
        lastAction: "Follow-up email sent"
      },
      {
        name: "Sara Thomas",
        email: "sara@smallworks.dev",
        phone: "+91 98765 30303",
        company: "SmallWorks",
        budget: 25000,
        scoreLabel: "cold",
        scoreValue: 42,
        status: "new",
        notes: "Exploring options for next quarter.",
        lastAction: "Awaiting nurture sequence"
      }
    ]);
  }
};

export const buildLeadAnalytics = (leads) => ({
  stats: {
    total: leads.length,
    hot: leads.filter((lead) => lead.scoreLabel === "hot").length,
    warm: leads.filter((lead) => lead.scoreLabel === "warm").length,
    cold: leads.filter((lead) => lead.scoreLabel === "cold").length
  },
  funnel: ["new", "contacted", "qualified", "proposal", "won", "lost"].map((stage) => ({
    stage,
    value: leads.filter((lead) => lead.status === stage).length
  })),
  stageMix: Object.keys(stageWeight).map((stage) => ({
    stage,
    value: leads.filter((lead) => lead.status === stage).length
  }))
});
