import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["about", "schedule", "speakers", "sponsors", "venue", "faq", "contact"],
    required: true,
  },
  title: String,
  content: mongoose.Schema.Types.Mixed, // shape depends on type
  enabled: { type: Boolean, default: true },
});

const fieldSchema = new mongoose.Schema({
  key: { type: String, enum: ["email", "phone", "year"] },
  label: { type: String, required: true },
  type: {
    type: String,
    enum: ["text", "textarea", "email", "phone", "number", "dropdown", "radio", "checkbox", "date"],
    required: true,
  },
  required: { type: Boolean, default: false },
  options: [String],
});

const ticketSchema = new mongoose.Schema({
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  registeredCount: { type: Number, default: 0 },
});

const eventSchema = new mongoose.Schema(
  {
    orgId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, index: true },
    description: String,
    category: String,
    date: Date,
    startTime: String,
    endTime: String,
    venue: String,
    mode: { type: String, enum: ["online", "offline"], default: "offline" },
    organizer: String,
    contact: String,
    banner: String,
    logo: String,
    status: { type: String, enum: ["draft", "published", "closed", "cancelled"], default: "draft" },
    registrationStart: Date,
    registrationEnd: Date,
    maxRegistrations: Number,
    totalRegistered: { type: Number, default: 0 },
    theme: {
      primaryColor: { type: String, default: "#4f46e5" },
      backgroundColor: { type: String, default: "#f9fafb" },
      font: { type: String, default: "Inter" },
    },
    page: {
      heading: String,
      tagline: String,
      highlights: [String],
    },
    sections: [sectionSchema], // array order = display order
    formFields: [fieldSchema],
    tickets: [ticketSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Event", eventSchema);