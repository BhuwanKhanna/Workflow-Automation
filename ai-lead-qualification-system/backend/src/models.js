import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
  },
  { timestamps: true }
);

const leadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    company: String,
    budget: { type: Number, default: 0 },
    scoreLabel: {
      type: String,
      enum: ["hot", "warm", "cold"],
      default: "warm"
    },
    scoreValue: { type: Number, default: 50 },
    status: {
      type: String,
      enum: ["new", "contacted", "qualified", "proposal", "won", "lost"],
      default: "new"
    },
    notes: String,
    lastAction: String
  },
  { timestamps: true }
);

export const Admin = mongoose.model("LeadAdmin", adminSchema);
export const Lead = mongoose.model("Lead", leadSchema);
