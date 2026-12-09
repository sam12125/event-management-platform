import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    ticketId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ticketName: String,
    name: String,
    email: { type: String, lowercase: true, trim: true },
    phone: String,
    answers: [
      {
        _id: false,
        fieldId: String,
        label: String,
        value: mongoose.Schema.Types.Mixed,
      },
    ],
    emailStatus: { type: String, enum: ["pending", "sent", "failed"], default: "pending" },
  },
  { timestamps: true }
);

registrationSchema.index({ eventId: 1, createdAt: -1 });
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });

export default mongoose.model("Registration", registrationSchema);