import inquirer from 'inquirer';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { mdToPdf } from 'md-to-pdf';
import { md2docx } from '@m2d/md2docx';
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
                margin: { top: '8mm', right: '10.5mm', bottom: '8mm', left: '10.5mm' },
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
        const blob = await md2docx(markdownContent) as any;
        const buffer = Buffer.from(await blob.arrayBuffer());
        fs.writeFileSync(outputPath, buffer);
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
