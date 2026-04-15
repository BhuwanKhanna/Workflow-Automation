import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Admin, Lead } from "./models.js";
import { buildLeadAnalytics, notifySlack, scoreLead, sendFollowUpEmail } from "./services.js";

const createToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || "dev-secret", { expiresIn: "7d" });

export const signup = async (req, res) => {
  const { name, email, password } = req.body;
  const existing = await Admin.findOne({ email });

  if (existing) {
    res.status(400);
    throw new Error("Admin already exists.");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const admin = await Admin.create({ name, email, password: hashedPassword });

  res.status(201).json({
    token: createToken(admin._id),
    admin: { id: admin._id, name: admin.name, email: admin.email }
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email });

  if (!admin || !(await bcrypt.compare(password, admin.password))) {
    res.status(401);
    throw new Error("Invalid credentials.");
  }

  res.json({
    token: createToken(admin._id),
    admin: { id: admin._id, name: admin.name, email: admin.email }
  });
};

export const createLead = async (req, res) => {
  const scoring = await scoreLead(req.body);
  const lead = await Lead.create({
    ...req.body,
    scoreLabel: scoring.scoreLabel,
    scoreValue: scoring.scoreValue,
    notes: req.body.notes || scoring.summary,
    lastAction: "Lead created"
  });

  await sendFollowUpEmail(lead);
  if (lead.scoreLabel === "hot") {
    await notifySlack(lead);
  }

  res.status(201).json(lead);
};

export const getDashboard = async (req, res) => {
  const leads = await Lead.find().sort({ createdAt: -1 });
  res.json({
    ...buildLeadAnalytics(leads),
    leads
  });
};

export const updateLeadStatus = async (req, res) => {
  const lead = await Lead.findById(req.params.id);

  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  lead.status = req.body.status || lead.status;
  lead.lastAction = req.body.lastAction || `Stage changed to ${lead.status}`;
  await lead.save();

  res.json(lead);
};
