#!/usr/bin/env node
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
function getGitStatus() {
    try {
        const status = execSync('git status --porcelain=v1').toString();
        return status.length > 0;
    } catch (e) {
        return false;
    }
}

async function convertToPdf(markdownContent, outputPath) {
    console.log(`Generating PDF -> ${outputPath}...`);
    try {
        const pdf = await mdToPdf({ content: markdownContent }, {
            dest: outputPath,
            pdf_options: {
                format: 'A4',
                margin: { top: '20mm', right: '20mm', bottom: '20mm', left: '20mm' },
            }
        });
        console.log('✅ PDF generated successfully.\n');
    } catch (error) {
        console.error('❌ Failed to generate PDF:', error);
    }
}

async function convertToDocx(markdownContent, outputPath) {
    console.log(`Generating DOCX -> ${outputPath}...`);
    try {
        const html = await marked.parse(markdownContent);
        // Include some basic styling for DOCX conversion
        const styledHtml = `
            <!DOCTYPE html>
            <html>
                <head>
                    <style>
                        body { font-family: 'Arial', sans-serif; font-size: 11pt; line-height: 1.5; }
                        h1, h2, h3, h4 { color: #333; margin-top: 15pt; margin-bottom: 5pt; }
                        p, li { margin-bottom: 8pt; }
                        a { color: #0066cc; text-decoration: none; }
                    </style>
                </head>
                <body>
                    ${html}
                </body>
            </html>
        `;
        const buffer = await htmlToDocx(styledHtml, null, {
            table: { row: { cantSplit: true } },
            footer: true,
            pageNumber: true,
        });
        fs.writeFileSync(outputPath, buffer);
        console.log('✅ DOCX generated successfully.\n');
    } catch (error) {
        console.error('❌ Failed to generate DOCX:', error);
    }
}

async function runExport() {
    console.log('📄 Resume Output Generator');

    // Check if resume.md exists
    if (!fs.existsSync(resumePath)) {
        console.error("❌ `resume.md` not found! Please create it or use the template provided.");
        return;
    }

    const defaultName = `resume-${format(new Date(), 'yyyy-MM-dd-HH-mm-ss')}`;

    const answers = await inquirer.prompt([
        {
            type: 'input',
            name: 'filename',
            message: 'Enter output filename (without extension):',
            default: defaultName
        },
        {
            type: 'rawlist',
            name: 'format',
            message: 'Which format(s) do you want to generate (use arrow keys and press Enter)?',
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
            when: (answers) => answers.commit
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
        } catch (error) {
            console.error('❌ Failed to commit to Git:', error.message);
        }
    }
}

runExport();
