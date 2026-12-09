import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    ticketId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ticketName: String,
    // denormalised for search and CSV
    name: String,
    email: { type: String, lowercase: true, trim: true },
    phone: String,
    // snapshot of every submitted field (label kept, so renaming a field later is safe)
    answers: [
      {
        _id: false,
        fieldId: String,
        label: String,
        value: mongoose.Schema.Types.Mixed,
      },
    ],
  },
  { timestamps: true }
);

registrationSchema.index({ eventId: 1, createdAt: -1 });
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true }); // one registration per email per event

export default mongoose.model("Registration", registrationSchema);