# ClassRecall Lecture Studio

Build a complete, responsive educational technology web application called CLASSRECALL — Smart Video Lecture Recording App.

PROJECT PURPOSE:

ClassRecall helps students record classroom lectures, organize recordings, replay lessons and revise using transcripts, summaries and bookmarks.

SLOGAN:

"Your lecture. Your time. Your learning."

IMPORTANT DEVELOPMENT INSTRUCTIONS:

Build a complete, presentation-ready MVP with a structure that supports future development. Prioritize functionality over excessive visual decoration. Keep the implementation simple, efficient and maintainable.

BRANDING AND DESIGN:

Follow the original ClassRecall presentation design.

Use:

- Deep navy: #101A3B
- Cyan/turquoise: #38C5D5
- Purple: #7650C8
- Blue: #2861C5
- Recording red: #E94355
- White and light lavender for application content areas.

Design a modern educational technology product with:

- Clean typography.
- Rounded cards.
- Subtle shadows.
- Professional icons.
- Consistent spacing.
- Smooth but minimal transitions.
- Responsive desktop and mobile layouts.

The student dashboard should have a modern application layout with a sidebar, top navigation, search bar, lecture video preview and course cards.

APPLICATION PAGES:

1. LANDING PAGE

Create a professional homepage with:

- ClassRecall branding.
- Navigation.
- Hero headline: "Never Miss an Important Lecture Again."
- Description of the application.
- Explore ClassRecall and See How It Works buttons.
- Application dashboard preview.
- Main features.
- Three-step explanation of how it works.
- Student benefits.
- Privacy and permission notice.
- Footer.

2. STUDENT DASHBOARD

Create a functional student dashboard featuring:

- Welcome message.
- Total recorded lectures.
- Total courses.
- Recently watched lectures.
- Recently added recordings.
- Quick recording action.
- Course overview.
- Study activity overview.

3. MY LECTURES

Build a lecture library with:

- Search functionality.
- Course filters.
- Lecture cards and thumbnails.
- Lecture title, lecturer, course, date and duration.
- Play lecture functionality.
- Bookmark functionality.
- Sample lecture data.

4. RECORD LECTURE

Create an interactive recording interface featuring:

- Course selection.
- Lecture title and lecturer inputs.
- Camera preview.
- Start recording.
- Pause and resume.
- Stop recording.
- Recording timer.
- Save recording.

Where supported, implement real browser recording using MediaRecorder and appropriate camera/microphone permissions. Save completed recordings locally using IndexedDB where practical.

Never pretend a recording has been captured when it has not. Handle unsupported browsers and denied permissions gracefully.

5. LECTURE DETAILS

Create a lecture viewing experience featuring:

- Video player.
- Lecture information.
- Transcript tab.
- AI Summary tab.
- Bookmarks.
- Related lectures.

Use sample transcript and summary content for demonstration. Clearly distinguish sample content from live AI processing.

6. BOOKMARKS

Display saved lectures and important bookmarked moments. Allow users to add, remove and revisit bookmarks.

7. ABOUT CLASSRECALL

Explain:

- The problem being solved.
- The proposed solution.
- Main features.
- Benefits to students.
- Responsible recording and privacy.
- Future development plans.

FUNCTIONAL REQUIREMENTS:

Make the application interactive, not just a collection of static designs.

Implement:

- Working navigation.
- Functional buttons.
- Search and filtering.
- Interactive tabs.
- Working bookmarks.
- Video playback.
- Recording functionality where supported.
- Form validation.
- Persistent local demo data.
- Responsive mobile navigation.

TECHNICAL REQUIREMENTS:

- Use the existing Lovable project stack.
- Use reusable components.
- Avoid unnecessary dependencies.
- No Supabase or paid external APIs.
- No complicated authentication.
- Use localStorage for simple preferences and data.
- Use IndexedDB for locally stored video recordings where appropriate.
- Do not build backend integrations that are not required for this MVP.

IMPORTANT:

Do not overcomplicate the application. Do not spend development effort on unnecessary animations or decorative sections.

Ensure all pages are connected and accessible.

FINAL OBJECTIVE:

Deliver a polished, functional ClassRecall web application prototype that demonstrates how students can record, save, organize, replay and revise classroom lectures.

The application must be suitable for a live academic project presentation and have a foundation that can be expanded into a full educational mobile application in the future.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/988a63d8-026a-4d60-a3bc-959902428b12).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
