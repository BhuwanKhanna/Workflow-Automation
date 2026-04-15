import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import { errorHandler } from "./middleware.js";
import { router } from "./routes.js";
import { seedLeadProject } from "./services.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5002);

app.use(
  cors({
    origin: process.env.CLIENT_URL?.split(",") || "*"
  })
);
app.use(express.json());
app.use(morgan("dev"));
app.use("/api", router);
app.use(errorHandler);

const startServer = async () => {
  try {
    await mongoose.connect(
      process.env.MONGO_URI || "mongodb://127.0.0.1:27017/ai_lead_qualification_system"
    );
    await seedLeadProject();
    app.listen(PORT, () => {
      console.log(`Lead qualification backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start backend", error);
    process.exit(1);
  }
};

startServer();
