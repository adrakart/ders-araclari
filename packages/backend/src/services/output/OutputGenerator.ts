import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import config from '../../config';
import logger from '../../config/logger';

export interface GeneratedFiles {
  pdf?: string;
  docx?: string;
  csv?: string;
  json?: string;
}

// Quiz output generator
export class QuizOutputGenerator {
  async generatePDF(quizData: any, outputPath?: string): Promise<string> {
    const filename = outputPath || path.join(config.storage.local.uploadPath, `quiz_${uuidv4()}.pdf`);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        info: {
          Title: quizData.title || 'Quiz',
          Author: 'EduAI Content Generator',
        },
      });

      const stream = fs.createWriteStream(filename);
      doc.pipe(stream);

      // Title
      doc.fontSize(20).font('Helvetica-Bold').text(quizData.title || 'Quiz', {
        align: 'center',
      });
      doc.moveDown(2);

      // Instructions
      doc.fontSize(11).font('Helvetica')
        .text('Ad Soyad: _________________________', { align: 'left' });
      doc.text('Tarih: ______________', { align: 'left' });
      doc.moveDown(2);

      // Questions
      if (quizData.questions && Array.isArray(quizData.questions)) {
        quizData.questions.forEach((question: any, index: number) => {
          // Check if we need a new page
          if (doc.y > 700) {
            doc.addPage();
          }

          // Question number and text
          doc.fontSize(12).font('Helvetica-Bold')
            .text(`${index + 1}. `, { continued: true })
            .font('Helvetica')
            .text(question.questionText || question.question_text || '');

          doc.moveDown(0.5);

          // Options
          if (question.options && Array.isArray(question.options)) {
            question.options.forEach((option: string, optIndex: number) => {
              doc.fontSize(11).text(`   ${option}`, { indent: 20 });
            });
          }

          doc.moveDown(1.5);
        });
      }

      // Answer Key (new page)
      doc.addPage();
      doc.fontSize(16).font('Helvetica-Bold').text('CEVAP ANAHTARI', {
        align: 'center',
      });
      doc.moveDown(2);

      if (quizData.questions && Array.isArray(quizData.questions)) {
        quizData.questions.forEach((question: any, index: number) => {
          const correctAnswer = question.correctAnswer || question.correct_answer || '';
          const explanation = question.explanation || '';

          doc.fontSize(11).font('Helvetica-Bold')
            .text(`${index + 1}. ${correctAnswer}`, { continued: explanation ? true : false });

          if (explanation) {
            doc.font('Helvetica').text(` - ${explanation}`);
          }

          doc.moveDown(0.5);
        });
      }

      doc.end();

      stream.on('finish', () => {
        logger.info(`Quiz PDF generated: ${filename}`);
        resolve(filename);
      });

      stream.on('error', reject);
    });
  }

  generateKahootCSV(quizData: any): string {
    const rows: string[][] = [];

    // Kahoot format header
    rows.push(['Question', 'Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Time limit', 'Correct answer(s)']);

    if (quizData.questions && Array.isArray(quizData.questions)) {
      quizData.questions.forEach((question: any) => {
        const questionText = question.questionText || question.question_text || '';
        const options = question.options || [];
        const correctAnswer = question.correctAnswer || question.correct_answer || '';

        // Find correct answer index (1-based for Kahoot)
        let correctIndex = 1;
        options.forEach((opt: string, idx: number) => {
          if (opt.startsWith(correctAnswer) || opt.includes(correctAnswer)) {
            correctIndex = idx + 1;
          }
        });

        // Clean options (remove A), B), etc. prefix)
        const cleanOptions = options.map((opt: string) =>
          opt.replace(/^[A-D]\)\s*/, '')
        );

        rows.push([
          questionText,
          cleanOptions[0] || '',
          cleanOptions[1] || '',
          cleanOptions[2] || '',
          cleanOptions[3] || '',
          '30', // Default 30 seconds
          correctIndex.toString(),
        ]);
      });
    }

    // Convert to CSV
    return rows.map((row) =>
      row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')
    ).join('\n');
  }

  generateMoodleXML(quizData: any): string {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<quiz>\n';

    if (quizData.questions && Array.isArray(quizData.questions)) {
      quizData.questions.forEach((question: any, index: number) => {
        const questionText = question.questionText || question.question_text || '';
        const options = question.options || [];
        const correctAnswer = question.correctAnswer || question.correct_answer || '';

        xml += '  <question type="multichoice">\n';
        xml += `    <name><text>Soru ${index + 1}</text></name>\n`;
        xml += `    <questiontext format="html"><text><![CDATA[${questionText}]]></text></questiontext>\n`;
        xml += '    <shuffleanswers>true</shuffleanswers>\n';
        xml += '    <single>true</single>\n';

        options.forEach((opt: string) => {
          const isCorrect = opt.startsWith(correctAnswer);
          const cleanOpt = opt.replace(/^[A-D]\)\s*/, '');
          const fraction = isCorrect ? '100' : '0';

          xml += `    <answer fraction="${fraction}" format="html">\n`;
          xml += `      <text><![CDATA[${cleanOpt}]]></text>\n`;
          xml += '    </answer>\n';
        });

        xml += '  </question>\n';
      });
    }

    xml += '</quiz>';
    return xml;
  }
}

// Lesson Plan output generator
export class LessonPlanOutputGenerator {
  async generatePDF(lessonPlanData: any, outputPath?: string): Promise<string> {
    const filename = outputPath || path.join(config.storage.local.uploadPath, `lesson_${uuidv4()}.pdf`);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        info: {
          Title: lessonPlanData.title || 'Ders Planı',
          Author: 'EduAI Content Generator',
        },
      });

      const stream = fs.createWriteStream(filename);
      doc.pipe(stream);

      // Header
      doc.fontSize(18).font('Helvetica-Bold').text(lessonPlanData.title || 'Ders Planı', {
        align: 'center',
      });
      doc.moveDown(1);

      // Metadata
      doc.fontSize(11).font('Helvetica');
      if (lessonPlanData.subject) {
        doc.text(`Ders: ${lessonPlanData.subject}`);
      }
      if (lessonPlanData.gradeLevel) {
        doc.text(`Sınıf: ${lessonPlanData.gradeLevel}`);
      }
      if (lessonPlanData.duration) {
        doc.text(`Süre: ${lessonPlanData.duration} dakika`);
      }
      doc.moveDown(1);

      // Objectives
      if (lessonPlanData.objectives && lessonPlanData.objectives.length > 0) {
        doc.fontSize(14).font('Helvetica-Bold').text('Kazanımlar / Hedefler');
        doc.moveDown(0.5);
        doc.fontSize(11).font('Helvetica');
        lessonPlanData.objectives.forEach((obj: string) => {
          doc.text(`• ${obj}`, { indent: 20 });
        });
        doc.moveDown(1);
      }

      // Materials
      if (lessonPlanData.materials && lessonPlanData.materials.length > 0) {
        doc.fontSize(14).font('Helvetica-Bold').text('Materyaller');
        doc.moveDown(0.5);
        doc.fontSize(11).font('Helvetica');
        lessonPlanData.materials.forEach((mat: string) => {
          doc.text(`• ${mat}`, { indent: 20 });
        });
        doc.moveDown(1);
      }

      // Phases (5E Model)
      if (lessonPlanData.phases && lessonPlanData.phases.length > 0) {
        doc.fontSize(14).font('Helvetica-Bold').text('Ders Aşamaları');
        doc.moveDown(0.5);

        lessonPlanData.phases.forEach((phase: any) => {
          if (doc.y > 700) doc.addPage();

          doc.fontSize(12).font('Helvetica-Bold')
            .text(`${phase.name} (${phase.duration || '?'} dk)`, { underline: true });
          doc.moveDown(0.3);

          doc.fontSize(11).font('Helvetica');

          if (phase.activities && phase.activities.length > 0) {
            doc.font('Helvetica-Bold').text('Aktiviteler:', { indent: 10 });
            doc.font('Helvetica');
            phase.activities.forEach((act: string) => {
              doc.text(`• ${act}`, { indent: 30 });
            });
          }

          if (phase.teacherActions && phase.teacherActions.length > 0) {
            doc.font('Helvetica-Bold').text('Öğretmen:', { indent: 10 });
            doc.font('Helvetica');
            phase.teacherActions.forEach((act: string) => {
              doc.text(`• ${act}`, { indent: 30 });
            });
          }

          if (phase.studentActions && phase.studentActions.length > 0) {
            doc.font('Helvetica-Bold').text('Öğrenci:', { indent: 10 });
            doc.font('Helvetica');
            phase.studentActions.forEach((act: string) => {
              doc.text(`• ${act}`, { indent: 30 });
            });
          }

          doc.moveDown(1);
        });
      }

      // Assessment
      if (lessonPlanData.assessment) {
        doc.fontSize(14).font('Helvetica-Bold').text('Değerlendirme');
        doc.moveDown(0.3);
        doc.fontSize(11).font('Helvetica').text(lessonPlanData.assessment, { indent: 20 });
        doc.moveDown(1);
      }

      // Differentiation
      if (lessonPlanData.differentiation) {
        doc.addPage();
        doc.fontSize(14).font('Helvetica-Bold').text('Farklılaştırma');
        doc.moveDown(0.5);

        const diff = lessonPlanData.differentiation;
        if (diff.struggling && diff.struggling.length > 0) {
          doc.fontSize(11).font('Helvetica-Bold').text('Destek Gereken Öğrenciler:', { indent: 10 });
          doc.font('Helvetica');
          diff.struggling.forEach((item: string) => {
            doc.text(`• ${item}`, { indent: 30 });
          });
        }

        if (diff.advanced && diff.advanced.length > 0) {
          doc.font('Helvetica-Bold').text('İleri Düzey Öğrenciler:', { indent: 10 });
          doc.font('Helvetica');
          diff.advanced.forEach((item: string) => {
            doc.text(`• ${item}`, { indent: 30 });
          });
        }
      }

      doc.end();

      stream.on('finish', () => {
        logger.info(`Lesson plan PDF generated: ${filename}`);
        resolve(filename);
      });

      stream.on('error', reject);
    });
  }
}

// Worksheet output generator
export class WorksheetOutputGenerator {
  async generatePDF(worksheetData: any, outputPath?: string): Promise<string> {
    const filename = outputPath || path.join(config.storage.local.uploadPath, `worksheet_${uuidv4()}.pdf`);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        info: {
          Title: worksheetData.title || 'Çalışma Kağıdı',
          Author: 'EduAI Content Generator',
        },
      });

      const stream = fs.createWriteStream(filename);
      doc.pipe(stream);

      // Title
      doc.fontSize(18).font('Helvetica-Bold').text(worksheetData.title || 'Çalışma Kağıdı', {
        align: 'center',
      });
      doc.moveDown(1);

      // Student info section
      doc.fontSize(11).font('Helvetica')
        .text('Ad Soyad: _________________________', { align: 'left' });
      doc.text('Sınıf: __________  Tarih: ______________', { align: 'left' });
      doc.moveDown(1.5);

      // Instructions
      if (worksheetData.instructions) {
        doc.fontSize(12).font('Helvetica-Bold').text('Yönergeler:');
        doc.fontSize(11).font('Helvetica').text(worksheetData.instructions, { indent: 20 });
        doc.moveDown(1.5);
      }

      // Sections
      if (worksheetData.sections && Array.isArray(worksheetData.sections)) {
        worksheetData.sections.forEach((section: any, sectionIndex: number) => {
          if (doc.y > 700) doc.addPage();

          // Section title
          if (section.title) {
            doc.fontSize(14).font('Helvetica-Bold').text(section.title);
            doc.moveDown(0.5);
          }

          // Section items
          if (section.items && Array.isArray(section.items)) {
            doc.fontSize(11).font('Helvetica');
            section.items.forEach((item: string, itemIndex: number) => {
              doc.text(`${itemIndex + 1}. ${item}`, { indent: 20 });
              doc.moveDown(0.3);

              // Add answer space
              if (section.type === 'writing' || section.type === 'questions') {
                doc.text('_'.repeat(60), { indent: 25 });
                doc.moveDown(0.5);
              }
            });
          }

          doc.moveDown(1);
        });
      }

      doc.end();

      stream.on('finish', () => {
        logger.info(`Worksheet PDF generated: ${filename}`);
        resolve(filename);
      });

      stream.on('error', reject);
    });
  }
}

// Main output generator factory
export class OutputGenerator {
  private quizGenerator = new QuizOutputGenerator();
  private lessonPlanGenerator = new LessonPlanOutputGenerator();
  private worksheetGenerator = new WorksheetOutputGenerator();

  async generateOutputFiles(
    format: string,
    content: any
  ): Promise<GeneratedFiles> {
    const files: GeneratedFiles = {};

    try {
      // Generate JSON
      files.json = JSON.stringify(content, null, 2);

      // Generate format-specific outputs
      if (format.startsWith('quiz_')) {
        files.pdf = await this.quizGenerator.generatePDF(content);
        files.csv = this.quizGenerator.generateKahootCSV(content);
      } else if (format.startsWith('lesson_plan_')) {
        files.pdf = await this.lessonPlanGenerator.generatePDF(content);
      } else if (format.startsWith('worksheet_')) {
        files.pdf = await this.worksheetGenerator.generatePDF(content);
      }

      return files;
    } catch (error) {
      logger.error('Output generation failed:', error);
      throw error;
    }
  }
}

export const outputGenerator = new OutputGenerator();
