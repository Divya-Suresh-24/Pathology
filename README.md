# VPTH 7342 Anatomic Pathology I: course site

Lectures, podcasts, lab handouts and lab practice for VPTH 7342 at the Iowa State University College of Veterinary Medicine.

**Open the site:** https://divya-suresh-24.github.io/Pathology/

## What is where

| File | What it is |
|---|---|
| `index.html`, `assets/` | The course site: all weeks, week pages, lecture pages, lab pages, exams, resources |
| `content.json` | All course content: titles, dates, objectives, links, flashcards, quizzes |
| `admin.html` | Instructor tools for editing `content.json` and replacing handouts |
| `handouts/` | Student lab handouts: a Word file per lab plus a `.json` file that draws the on-page preview, and `img/` with the specimen photos (never put answer keys here; the site is public) |
| `practice.html` | Interactive practice stations for all 12 labs plus exam practice sets. Lab pages show one station at a time with `practice.html?embed=1#station-id` |
| `resources/` | Course-wide files such as the CLASS-C guide |

## Updating the site each year

Open **Instructor tools** (link at the bottom of the site menu, or `admin.html`).

1. Create a GitHub fine-grained token for this repository with **Contents: Read and write**.
2. Paste it into Instructor tools and choose **Connect**.
3. Edit the course, weeks, lectures, labs, exams and resources. Replace a lab handout by choosing a new Word or PDF file.
4. Choose **Save changes to the site**. The site updates in about a minute.

Text formats used in Instructor tools:

- Flashcards: one per line, `term | answer`
- Quiz: one block per question, separated by a blank line

```
Q: Which type of necrosis is typical of the CNS?
- Coagulative
* Liquefactive
- Caseous
Why: The CNS lacks a fibrous interstitium and is rich in lytic enzymes.
```

## Moving to the Vet Med server

The site is plain static files. Copy the whole folder to the server. On the server, edit in Instructor tools without connecting, choose **Download content.json**, and replace the file on the server (put new handouts in `handouts/` and use the same file name the lab page links to).

## Handouts

Each lab handout comes from one source in three forms: the Word download (`handouts/lab-NN-*.docx`), a PDF of the same file (`.pdf`) and the on-page preview (`.json`). Answer keys are built in the same template but are **not** stored in this public repository. Both were built in the same template (cardinal title band, objectives, cases with history, photos, numbered questions with answer lines, quick reference page).

If an instructor uploads a replacement handout in Instructor tools, the lab page switches to a download link only, so students never see a preview that no longer matches the file.

## Podcasts and transcripts

In Instructor tools, open a lecture and either:

- **Upload the audio** (MP3 or M4A, up to 25 MB). It plays on the lecture page with speed buttons (0.75×–2×) and a download link. Files go in `podcasts/`.
- **Paste an Echo360 or Box link.** The page embeds that player and shows a backup link. Echo360 adds captions and a downloadable transcript automatically.

For the transcript, upload a `.txt` or `.vtt` file (for example the caption file Echo360 makes). Students can read it on the page under **Read the transcript** and download it. Word and PDF transcripts are offered as a download only. Files go in `transcripts/`.
