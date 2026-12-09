export const FONTS = ["Inter", "Poppins", "Roboto", "Montserrat", "Lora", "Playfair Display"];

export const SECTION_DEFS = {
  about: { label: "About the Event", empty: () => ({ text: "", image: "" }) },
  schedule: { label: "Event Schedule", empty: () => ({ items: [{ time: "", title: "", description: "" }] }) },
  speakers: { label: "Speakers / Guests", empty: () => ({ items: [{ name: "", role: "", bio: "", photo: "" }] }) },
  sponsors: { label: "Sponsors", empty: () => ({ items: [{ name: "", logo: "", website: "" }] }) },
  venue: { label: "Venue Details", empty: () => ({ address: "", mapLink: "", notes: "" }) },
  faq: { label: "FAQs", empty: () => ({ items: [{ question: "", answer: "" }] }) },
  contact: { label: "Contact Information", empty: () => ({ email: "", phone: "", website: "" }) },
};

// [key, label, kind] for sections made of repeated items
export const ITEM_FIELDS = {
  schedule: [["time", "Time (e.g. 10:00 AM)"], ["title", "Session title"], ["description", "Description", "textarea"]],
  speakers: [["name", "Name"], ["role", "Role / company"], ["bio", "Bio", "textarea"], ["photo", "Photo", "image"]],
  sponsors: [["name", "Sponsor name"], ["logo", "Logo", "image"], ["website", "Website (https://...)"]],
  faq: [["question", "Question"], ["answer", "Answer", "textarea"]],
};