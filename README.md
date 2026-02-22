# Resume Manager

A simple Node.js project to track and generate your resume into PDF and DOCX formats. It tracks changes using Git so you can manage version history easily.

## Features
- Write your resume in standard Markdown format (`resume.md`).
- Convert it to high-quality PDF and DOCX formats.
- Set custom names for exported files (or default to current timestamp).
- Automatically commit changes to track your resume updates over time.

## Documentation
For a deep dive into how this script works and the libraries it uses, see the [Architecture Guide](ARCHITECTURE.md).

## Prerequisites
- Node.js (v14 or newer recommended)
- Git (for tracking changes)

## Setup
If you haven't already:
```bash
npm install
```

## Usage

1. **Edit your Resume:**
   Open `resume.md` and edit your content.

2. **Generate and Commit:**
   Run the following command:
   ```bash
   npm start
   ```
   *(Or you can use `npm run resume:start`)*

   To make it even easier, you can link the command globally so you only have to type `resume`:
   ```bash
   npm link
   # Now you can just run this anywhere in your terminal:
   resume
   ```

   The script will prompt you:
   - To input an output file name.
   - To choose the format (PDF, DOCX, or Both).
   - Whether to commit your changes to Git (if any changes were made in `resume.md`).
   - For a Git commit message.

3. **Find your Files:**
   The exported PDF and/or DOCX files will be saved in the `exports/` folder.
   
## Version Tracking
If you agreed to commit, your changes to `resume.md` are saved in Git. You can use standard Git commands to view history:
```bash
git log
git diff
```
