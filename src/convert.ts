import inquirer from 'inquirer';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { mdToPdf } from 'md-to-pdf';
import { marked } from 'marked';
import htmlToDocx from 'html-to-docx';
import { format } from 'date-fns';

const resumePath = path.resolve('resume.md');
const exportsDir = path.resolve('exports');

// Ensure exports directory exists
if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir);
}

// Function to get current git branch and changes
function getGitStatus(): boolean {
    try {
        const status = execSync('git status --porcelain=v1').toString();
        return status.length > 0;
    } catch (e) {
        return false;
    }
}

async function convertToPdf(markdownContent: string, outputPath: string): Promise<void> {
    console.log(`Generating PDF -> ${outputPath}...`);
    try {
        const cssPath = path.resolve('src', 'resume.css');
        await mdToPdf({ content: markdownContent }, {
            dest: outputPath,
            css: fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '',
            pdf_options: {
                format: 'A4',
                margin: { top: '9mm', right: '12mm', bottom: '9mm', left: '12mm' },
                printBackground: true,
            },
            launch_options: {
                args: ['--no-sandbox', '--disable-setuid-sandbox'],
            },
        });
        console.log('✅ PDF generated successfully.\n');
    } catch (error) {
        console.error('❌ Failed to generate PDF:', error);
    }
}

async function convertToDocx(markdownContent: string, outputPath: string): Promise<void> {
    console.log(`Generating DOCX -> ${outputPath}...`);
    try {
        const html = await marked.parse(markdownContent);
        const styledHtml = `
            <!DOCTYPE html>
            <html>
                <head>
                    <meta charset="utf-8">
                    <style>
                        /* Base */
                        body {
                            font-family: 'Georgia', 'Times New Roman', serif;
                            font-size: 10pt;
                            line-height: 1.5;
                            color: #111111;
                            margin: 0;
                            padding: 0;
                        }
                        /* Name / H1 */
                        h1 {
                            font-size: 20pt;
                            font-weight: 700;
                            text-align: center;
                            text-transform: uppercase;
                            letter-spacing: 2px;
                            color: #111111;
                            margin: 0 0 4pt 0;
                        }
                        /* Section Heading / H2 */
                        h2 {
                            font-size: 10pt;
                            font-weight: 700;
                            letter-spacing: 1.2px;
                            text-transform: uppercase;
                            color: #111111;
                            margin: 10pt 0 0 0;
                            padding-bottom: 2pt;
                            border-bottom: 1px solid #111111;
                        }
                        /* Job Title / Project Title / H3 */
                        h3 {
                            font-size: 10pt;
                            font-weight: 700;
                            color: #111111;
                            margin: 6pt 0 0 0;
                        }
                        h4 {
                            font-size: 9.5pt;
                            font-weight: 400;
                            font-style: italic;
                            color: #333333;
                            margin: 1pt 0 1pt 0;
                        }
                        /* Paragraphs */
                        p {
                            margin: 0 0 4pt 0;
                            color: #111111;
                        }
                        /* Lists */
                        ul {
                            margin: 2pt 0 4pt 0;
                            padding-left: 16pt;
                        }
                        li {
                            margin-bottom: 2pt;
                            color: #111111;
                        }
                        /* Italic / dates */
                        em {
                            font-style: italic;
                            color: #555555;
                            font-size: 9pt;
                        }
                        /* Links */
                        a { color: #111111; text-decoration: underline; }
                        /* Bold */
                        strong { font-weight: 700; color: #111111; }
                        /* HR */
                        hr {
                            border: none;
                            border-top: 1px solid #e2e8f0;
                            margin: 5pt 0;
                        }
                        /* Links */
                        a { color: #2563eb; text-decoration: none; }
                        /* Bold */
                        strong { font-weight: 600; color: #0f172a; }
                    </style>
                </head>
                <body>${html}</body>
            </html>
        `;
        const buffer = await htmlToDocx(styledHtml, null, {
            table: { row: { cantSplit: true } },
            footer: false,
            pageNumber: false,
            margins: {
                top: 720,    // 0.5 inch = 720 twips
                right: 864,  // 0.6 inch
                bottom: 720,
                left: 864,
            },
        });
        fs.writeFileSync(outputPath, buffer as Buffer);
        console.log('✅ DOCX generated successfully.\n');
    } catch (error) {
        console.error('❌ Failed to generate DOCX:', error);
    }
}

interface PromptAnswers {
    filename: string;
    format: string;
    commit: boolean;
    commitMessage: string;
}

async function runExport() {
    console.log('📄 Resume Output Generator');

    // Check if resume.md exists
    if (!fs.existsSync(resumePath)) {
        console.error("❌ `resume.md` not found! Please create it or use the template provided.");
        return;
    }

    const defaultName = `resume-${format(new Date(), 'yyyy-MM-dd-HH-mm-ss')}`;

    const answers = await inquirer.prompt<PromptAnswers>([
        {
            type: 'input',
            name: 'filename',
            message: 'Enter output filename (without extension):',
            default: defaultName
        },
        {
            type: 'rawlist',
            name: 'format',
            message: 'Which format(s) do you want to generate?',
            choices: [
                { name: 'PDF only', value: '1' },
                { name: 'DOCX only', value: '2' },
                { name: 'Both PDF and DOCX', value: '3' }
            ]
        },
        {
            type: 'confirm',
            name: 'commit',
            message: 'Commit the current resume.md changes to Git?',
            default: true,
            when: () => getGitStatus()
        },
        {
            type: 'input',
            name: 'commitMessage',
            message: 'Enter Git commit message:',
            default: 'Update resume',
            when: (answers: Partial<PromptAnswers>) => answers.commit
        }
    ]);

    const mdContent = fs.readFileSync(resumePath, 'utf8');

    if (['1', '3'].includes(answers.format)) {
        const pdfFile = path.join(exportsDir, `${answers.filename}.pdf`);
        await convertToPdf(mdContent, pdfFile);
    }

    if (['2', '3'].includes(answers.format)) {
        const docxFile = path.join(exportsDir, `${answers.filename}.docx`);
        await convertToDocx(mdContent, docxFile);
    }

    if (answers.commit) {
        try {
            console.log('Adding and committing changes to Git...');
            execSync('git add resume.md');
            execSync(`git commit -m "${answers.commitMessage}"`);
            console.log('✅ Changes committed to Git.');
        } catch (error: any) {
            console.error('❌ Failed to commit to Git:', error.message);
        }
    }
}

runExport();
