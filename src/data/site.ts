export interface SocialLink {
  label: string;
  href: string;
}

export const site = {
  name: "Husnul Fikri",
  avatar: "/images/avatar.jpg",
  affiliation: "IT student at Telkom University '26.",
  tagline: "Web apps, CLI tools, UI/UX work, and CTF write-ups.",
  description:
    "Personal portfolio and project archive of Husnul Fikri, Information Technology student at Telkom University 2026.",
  location: "Bandung, Indonesia",
  degree: "Information Technology · Telkom University (2026)",
  // Fill in your real links here. Empty strings are automatically omitted so no broken links render.
  links: [
    { label: "GitHub", href: "https://github.com/husnulfk" }
    // { label: 'LinkedIn', href: 'https://linkedin.com/in/your-username' },
    // { label: 'Instagram', href: 'https://instagram.com/your-username' },
    // { label: 'Email', href: 'mailto:you@example.com' },
  ] as SocialLink[]
};
