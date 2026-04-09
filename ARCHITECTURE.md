# Technical Architecture and Flow

This document outlines how the `resume-manager` works under the hood. It explains the core concepts, the chosen libraries, and how the script processes your Markdown file into a compiled destination format.

## Execution Flow

The core logic of the program lives inside `src/convert.ts` (compiled to `dist/convert.js`). When you type the `resume` command (or `npm start`), the following sequence occurs:

1. **Initialization**: The script imports necessary tools (Inquirer, file-system handlers, PDF/DOCX converters).
2. **Directory Checks**: It looks for the `exports/` directory. If it doesn't exist, it creates it.
3. **Execution Trigger (`runExport`)**: The main function runs. It checks if `resume.md` exists. If not, it halts.
4. **User Prompt (`inquirer`)**: It displays an interactive menu in the terminal asking for:
   - File name
   - Output format
   - Git commit confirmation and message
5. **Read File**: It uses Node's standard `fs.readFileSync` to read the raw Markdown text from `resume.md`.
6. **Conversion**: Based on your options:
   - **PDF Generation**: It sends the markdown to `md-to-pdf` and saves the buffer to an `.pdf` file.
   - **DOCX Generation**: It uses `@m2d/md2docx` to parse the Markdown directly into a Word Document blob, saving the output.
7. **Git Auto-Commit**: If requested and changes exist, it synchronously spawns `git add` and `git commit` via the Node `child_process` execution tool.

## Deep Dive into the Libraries

I chose the specific stack of dependencies to balance script size, processing speed, and formatting quality.

### 1. Inquirer (`inquirer`)
- **What it is**: An interactive command-line interface framework.
- **Why it's there**: Node by default only reads raw string input via `readline`. Building things like "radio button lists" and "yes/no confirmations" manually requires capturing keystrokes and manipulating standard out. `inquirer` provides pre-built, clean, animated prompt types (like `rawlist` or `confirm`).
- **Where it's used**: Capturing your configuration preferences before running conversions.

### 2. Markdown to PDF (`md-to-pdf`)
- **What it is**: A CLI and programmable tool that converts Markdown specifically into PDF using a headless Chromium browser instance under the hood (via Puppeteer).
- **Why it's there**: PDF generation is notoriously tricky to get right regarding page breaks, margins, and CSS styles. By using `md-to-pdf`, it renders the Markdown as an actual HTML web page, apples default GitHub-style CSS, styles it, and triggers a literal browser-level "Print to PDF". This yields incredibly accurate and professional looking results over older standard markdown parser PDF generators.
- **Where it's used**: The `convertToPdf` function.

### 3. Markdown to DOCX (`@m2d/md2docx`)
- **What it is**: A library that converts Markdown directly to Microsoft Word `.docx` binary buffers.
- **Why it's there**: Markdown doesn't map directly to Microsoft Word's complex XML structure (OOXML). Building a DOCX file from scratch is highly complex. While previously we used a two-step process to parse HTML, `@m2d/md2docx` cleanly converts the markdown string directly into an ArrayBuffer for saving as a Word file.
- **Where it's used**: The `convertToDocx` function.

### 5. Date-fns (`date-fns`)
- **What it is**: A modern JavaScript date utility library (often called the "lodash" for dates).
- **Why it's there**: JavaScript's native `Date` object is clunky when formatting strings (like `YYYY-MM-DD-HH-MM`). To keep the script robust and the default filename clean instead of a messy long unescaped string, it invokes the `format()` utility.

### 6. Built-in Node Libraries (`fs`, `path`, `child_process`)
The application relies heavily on Node.js core modules:
- `fs` (File System): Used to check if directories exist, create directories, read `resume.md`, and write out the final PDF/DOCX buffers.
- `path`: Used to resolve absolute file paths securely regardless of whether you are running the script on Windows or Mac.
- `child_process.execSync`: Used to run actual terminal commands (`git status`, `git add`, `git commit`) natively from within the JavaScript context, pausing the script execution thread until the command resolves.

## Extensibility

This architecture is highly extensible:
- You can pass customized CSS stylesheets into `mdToPdf` (currently configured to read from `src/resume.css` if it exists).
- If you wanted to support new generation types (like HTML exports), you simply add another `if` block checking for a new format answer and use an appropriate generator library to parse and write the output.
