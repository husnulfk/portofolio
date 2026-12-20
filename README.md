# Husnul Fikri Portfolio

Personal portfolio and archive for web apps, CLI tools, UI/UX studies, and CTF write-ups.

## Stack

- Astro 5 with View Transitions (`ClientRouter`)
- Tailwind CSS 4
- Astro Content Collections (MDX)
- Lenis smooth scroll and GSAP entrance transitions

## Local Development

```bash
npm install
npm run dev
```

Run type checks and build for production:

```bash
npm run check
npm run build
```

## Adding Content

### Projects

Copy `_templates/project.mdx` (or `_templates/archive-uiux.mdx` for UI/UX work) into `src/content/projects/<slug>.mdx`, fill in the frontmatter, and set `draft: false`.

- Set `status: "featured"` to show a core project on the home page.
- Set `category: "uiux"` to list a project in the UI/UX section on the home page and under the UI/UX filter on `/projects`.
- Save screenshots in `public/images/projects/` and reference them in `previewImages` or `coverImage`.

### CTF Write-ups

Copy `_templates/writeup.mdx` into `src/content/writeups/<slug>.mdx`, pick a category (`Web`, `Forensics`, `Crypto`, `Pwn`, `Reverse`, `Misc`), and set `draft: false`.

### Profile & Links

Edit `src/data/site.ts` to update profile details or the `links` array. Leave an `href` empty to omit that link.
