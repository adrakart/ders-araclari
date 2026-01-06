import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import xlsx from 'xlsx';
import Tesseract from 'tesseract.js';
import OpenAI from 'openai';
import config from '../../config';
import logger from '../../config/logger';

export interface ProcessedContent {
  text: string;
  metadata: {
    type: string;
    pages?: number;
    wordCount?: number;
    duration?: number;
    language?: string;
    [key: string]: unknown;
  };
}

export class FileProcessor {
  private openaiClient?: OpenAI;

  constructor() {
    if (config.ai.openai.apiKey) {
      this.openaiClient = new OpenAI({ apiKey: config.ai.openai.apiKey });
    }
  }

  async processFile(filePath: string, mimeType: string): Promise<ProcessedContent> {
    logger.info(`Processing file: ${filePath} (${mimeType})`);

    switch (mimeType) {
      case 'application/pdf':
        return this.processPDF(filePath);

      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      case 'application/msword':
        return this.processDOCX(filePath);

      case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      case 'application/vnd.ms-excel':
        return this.processExcel(filePath);

      case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      case 'application/vnd.ms-powerpoint':
        return this.processPPTX(filePath);

      case 'image/jpeg':
      case 'image/png':
      case 'image/gif':
      case 'image/webp':
        return this.processImage(filePath);

      case 'audio/mpeg':
      case 'audio/wav':
      case 'audio/webm':
      case 'audio/ogg':
        return this.processAudio(filePath);

      case 'text/plain':
      case 'text/csv':
        return this.processText(filePath);

      default:
        throw new Error(`Unsupported file type: ${mimeType}`);
    }
  }

  private async processPDF(filePath: string): Promise<ProcessedContent> {
    const dataBuffer = fs.readFileSync(filePath);

    try {
      const pdfData = await pdfParse(dataBuffer);

      // Check if it's a scanned PDF (mostly images, little text)
      if (pdfData.text.trim().length < 100 && pdfData.numpages > 0) {
        logger.info('PDF appears to be scanned, falling back to OCR');
        return this.performOCROnPDF(filePath);
      }

      return {
        text: pdfData.text,
        metadata: {
          type: 'pdf',
          pages: pdfData.numpages,
          wordCount: pdfData.text.split(/\s+/).length,
          author: pdfData.info?.Author,
          title: pdfData.info?.Title,
        },
      };
    } catch (error) {
      logger.error('PDF parsing failed:', error);
      throw new Error('Failed to parse PDF file');
    }
  }

  private async performOCROnPDF(filePath: string): Promise<ProcessedContent> {
    // For scanned PDFs, we would need to convert pages to images first
    // This is a simplified implementation
    return this.processImage(filePath);
  }

  private async processDOCX(filePath: string): Promise<ProcessedContent> {
    try {
      const result = await mammoth.extractRawText({ path: filePath });

      return {
        text: result.value,
        metadata: {
          type: 'docx',
          wordCount: result.value.split(/\s+/).length,
          warnings: result.messages.map((m) => m.message),
        },
      };
    } catch (error) {
      logger.error('DOCX parsing failed:', error);
      throw new Error('Failed to parse Word document');
    }
  }

  private async processExcel(filePath: string): Promise<ProcessedContent> {
    try {
      const workbook = xlsx.readFile(filePath);
      const sheets: string[] = [];

      workbook.SheetNames.forEach((sheetName) => {
        const sheet = workbook.Sheets[sheetName];
        const csv = xlsx.utils.sheet_to_csv(sheet);
        sheets.push(`=== Sheet: ${sheetName} ===\n${csv}`);
      });

      const text = sheets.join('\n\n');

      return {
        text,
        metadata: {
          type: 'excel',
          sheets: workbook.SheetNames.length,
          sheetNames: workbook.SheetNames,
          wordCount: text.split(/\s+/).length,
        },
      };
    } catch (error) {
      logger.error('Excel parsing failed:', error);
      throw new Error('Failed to parse Excel file');
    }
  }

  private async processPPTX(filePath: string): Promise<ProcessedContent> {
    // PowerPoint parsing is complex, using a simplified approach
    // In production, you might use libraries like pptx2json or node-pptx
    try {
      // For now, we'll just read any embedded XML text
      const text = `PowerPoint file uploaded. Please describe the content you want to extract or create from this presentation.`;

      return {
        text,
        metadata: {
          type: 'pptx',
          note: 'Full PowerPoint parsing requires additional processing',
        },
      };
    } catch (error) {
      logger.error('PPTX parsing failed:', error);
      throw new Error('Failed to parse PowerPoint file');
    }
  }

  private async processImage(filePath: string): Promise<ProcessedContent> {
    try {
      // Use Tesseract.js for OCR with Turkish language support
      const worker = await Tesseract.createWorker('tur+eng');

      const { data } = await worker.recognize(filePath);
      await worker.terminate();

      return {
        text: data.text,
        metadata: {
          type: 'image',
          confidence: data.confidence,
          wordCount: data.text.split(/\s+/).length,
          language: 'detected',
        },
      };
    } catch (error) {
      logger.error('Image OCR failed:', error);
      throw new Error('Failed to extract text from image');
    }
  }

  private async processAudio(filePath: string): Promise<ProcessedContent> {
    if (!this.openaiClient) {
      throw new Error('Audio transcription requires OpenAI API key');
    }

    try {
      // Use OpenAI Whisper for speech-to-text
      const transcription = await this.openaiClient.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: 'whisper-1',
        language: 'tr', // Default to Turkish, can be auto-detected
        response_format: 'text',
      });

      return {
        text: transcription,
        metadata: {
          type: 'audio',
          wordCount: transcription.split(/\s+/).length,
          language: 'tr',
        },
      };
    } catch (error) {
      logger.error('Audio transcription failed:', error);
      throw new Error('Failed to transcribe audio file');
    }
  }

  private async processText(filePath: string): Promise<ProcessedContent> {
    try {
      const text = fs.readFileSync(filePath, 'utf-8');

      return {
        text,
        metadata: {
          type: 'text',
          wordCount: text.split(/\s+/).length,
          lineCount: text.split('\n').length,
        },
      };
    } catch (error) {
      logger.error('Text file reading failed:', error);
      throw new Error('Failed to read text file');
    }
  }

  // Extract content from URL
  async processURL(url: string): Promise<ProcessedContent> {
    try {
      // Check if it's a YouTube URL
      if (url.includes('youtube.com') || url.includes('youtu.be')) {
        return this.processYouTubeURL(url);
      }

      // For other URLs, fetch and extract text
      const response = await fetch(url);
      const html = await response.text();

      // Simple HTML to text conversion
      const text = this.htmlToText(html);

      return {
        text,
        metadata: {
          type: 'url',
          url,
          wordCount: text.split(/\s+/).length,
        },
      };
    } catch (error) {
      logger.error('URL processing failed:', error);
      throw new Error('Failed to process URL');
    }
  }

  private async processYouTubeURL(url: string): Promise<ProcessedContent> {
    // Extract video ID
    const videoId = this.extractYouTubeVideoId(url);

    if (!videoId) {
      throw new Error('Invalid YouTube URL');
    }

    // Note: Actual YouTube transcript extraction requires the YouTube API or
    // third-party services. This is a placeholder implementation.
    return {
      text: `YouTube video: ${videoId}\n\nNote: Please provide the video transcript or describe the content for processing.`,
      metadata: {
        type: 'youtube',
        videoId,
        url,
      },
    };
  }

  private extractYouTubeVideoId(url: string): string | null {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  }

  private htmlToText(html: string): string {
    // Simple HTML to text conversion
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim();
  }
}

export const fileProcessor = new FileProcessor();
