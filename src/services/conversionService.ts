import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import DOMPurify from 'dompurify';
import { marked } from 'marked';

import { fileIcon, inferInputKind, type OutputFormat } from '../utils/fileTypes';
import {
  imageFilesToPdf,
  mergePdfs,
  optimizePdf,
  pdfToJpgImages,
  pdfToPngZip,
  pdfToTextWithWarning,
  pdfToZipOfImages,
  textLikeToPdf
} from './pdfService';
import { downloadBlob } from '../utils/download';

export type ConversionResult = {
  downloads: Array<{ blob: Blob; filename: string }>;
  message: string;
  experimental?: boolean;
  extraNotice?: string;
};

async function pdfToImageDownloads(file: File, format: 'png' | 'jpg'): Promise<ConversionResult> {
  if (format === 'png') {
    const zipBlob = await pdfToPngZip(file);
    if (zipBlob.type.startsWith('image/')) {
      return {
        downloads: [{ blob: zipBlob, filename: `${file.name.replace(/\.pdf$/i, '')}-pagina-1.png` }],
        message: 'PDF com uma página convertido para PNG.'
      };
    }
    return {
      downloads: [{ blob: zipBlob, filename: `${file.name.replace(/\.pdf$/i, '')}-paginas-png.zip` }],
      message: 'PDF convertido para imagens PNG em ZIP.'
    };
  }
  const images = await pdfToJpgImages(file);
  return {
    downloads: images.map((blob, index) => ({ blob, filename: `${file.name.replace(/\.pdf$/i, '')}-pagina-${index + 1}.jpg` })),
    message: 'PDF convertido para imagens JPG.'
  };
}

async function docxToPdf(file: File): Promise<ConversionResult> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const sanitized = DOMPurify.sanitize(result.value);
  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitized, 'text/html');
  const text = doc.body.textContent ?? '';
  const pdfBlob = await textLikeToPdf(new File([text], file.name.replace(/\.docx$/i, '.txt'), { type: 'text/plain' }), 'txt');
  return { downloads: [{ blob: pdfBlob, filename: file.name.replace(/\.docx$/i, '.pdf') }], message: 'DOCX convertido em PDF de forma experimental.', experimental: true };
}

async function xlsxToPdf(file: File): Promise<ConversionResult> {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const parts: string[] = [];
  wb.SheetNames.forEach((sheetName) => {
    const ws = wb.Sheets[sheetName];
    const json = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false }) as Array<Array<unknown>>;
    parts.push(`Planilha: ${sheetName}`);
    json.forEach((row) => parts.push(row.map((cell) => String(cell ?? '')).join(' | ')));
    parts.push('');
  });
  const pdfBlob = await textLikeToPdf(new File([parts.join('\n')], file.name.replace(/\.xlsx$/i, '.txt'), { type: 'text/plain' }), 'txt');
  return { downloads: [{ blob: pdfBlob, filename: file.name.replace(/\.xlsx$/i, '.pdf') }], message: 'XLSX convertido em PDF de forma experimental.', experimental: true };
}

async function markdownToPdf(file: File): Promise<ConversionResult> {
  const html = marked.parse(await file.text());
  const sanitized = DOMPurify.sanitize(String(html));
  const text = new DOMParser().parseFromString(sanitized, 'text/html').body.textContent ?? '';
  const pdfBlob = await textLikeToPdf(new File([text], file.name.replace(/\.(md|markdown)$/i, '.txt'), { type: 'text/plain' }), 'txt');
  return { downloads: [{ blob: pdfBlob, filename: file.name.replace(/\.(md|markdown)$/i, '.pdf') }], message: 'Markdown convertido em PDF.' };
}

async function htmlToPdf(file: File): Promise<ConversionResult> {
  const sanitized = DOMPurify.sanitize(await file.text(), { USE_PROFILES: { html: true } });
  const text = new DOMParser().parseFromString(sanitized, 'text/html').body.textContent ?? '';
  const pdfBlob = await textLikeToPdf(new File([text], file.name.replace(/\.html?$/i, '.txt'), { type: 'text/plain' }), 'txt');
  return { downloads: [{ blob: pdfBlob, filename: file.name.replace(/\.html?$/i, '.pdf') }], message: 'HTML sanitizado convertido em PDF.' };
}

export async function convertFiles(files: File[], outputFormat: OutputFormat): Promise<ConversionResult> {
  if (files.length === 0) {
    return { downloads: [], message: 'Adicione arquivos para iniciar.' };
  }
  const kind = inferInputKind(files[0]);
  if (outputFormat === 'pdf' && (kind === 'image' || kind === 'text')) {
    if (kind === 'image') {
      const blob = await imageFilesToPdf(files);
      return { downloads: [{ blob, filename: `${files[0].name.replace(/\.[^.]+$/, '')}.pdf` }], message: 'Imagens convertidas em PDF.' };
    }
    const blob = await textLikeToPdf(files[0], 'txt');
    return { downloads: [{ blob, filename: `${files[0].name.replace(/\.[^.]+$/, '')}.pdf` }], message: 'Texto convertido em PDF.' };
  }
  if (outputFormat === 'pdf-optimized' && kind === 'pdf') {
    const blob = await optimizePdf(files[0]);
    return { downloads: [{ blob, filename: `${files[0].name.replace(/\.pdf$/i, '')}-otimizado.pdf` }], message: 'PDF reempacotado para versão otimizada.' };
  }
  if (kind === 'pdf' && outputFormat === 'png') {
    return pdfToImageDownloads(files[0], 'png');
  }
  if (kind === 'pdf' && outputFormat === 'jpg') {
    return pdfToImageDownloads(files[0], 'jpg');
  }
  if (kind === 'pdf' && outputFormat === 'txt') {
    const { text, likelyScanned } = await pdfToTextWithWarning(files[0]);
    const blob = new Blob([text || 'Nenhum texto extraível foi encontrado.'], { type: 'text/plain;charset=utf-8' });
    return {
      downloads: [{ blob, filename: `${files[0].name.replace(/\.pdf$/i, '')}.txt` }],
      message: likelyScanned ? 'PDF processado, mas pode ser escaneado ou conter pouco texto extraível.' : 'Texto extraído do PDF.',
      extraNotice: likelyScanned ? 'PDF escaneado pode não gerar texto sem OCR.' : undefined
    };
  }
  if (kind === 'pdf' && outputFormat === 'zip') {
    const blob = await pdfToZipOfImages(files[0]);
    if (blob.type.startsWith('image/')) {
      return { downloads: [{ blob, filename: `${files[0].name.replace(/\.pdf$/i, '')}-pagina-1.png` }], message: 'PDF com uma página convertido para PNG.' };
    }
    return { downloads: [{ blob, filename: `${files[0].name.replace(/\.pdf$/i, '')}-imagens.zip` }], message: 'Imagens das páginas empacotadas em ZIP.' };
  }
  if (kind === 'image' && outputFormat === 'pdf') {
    const blob = await imageFilesToPdf(files);
    return { downloads: [{ blob, filename: `${files[0].name.replace(/\.[^.]+$/, '')}.pdf` }], message: 'Imagem convertida em PDF.' };
  }
  if (kind === 'text' && outputFormat === 'pdf') {
    const blob = await textLikeToPdf(files[0], files[0].name.endsWith('.csv') ? 'csv' : 'txt');
    return { downloads: [{ blob, filename: `${files[0].name.replace(/\.[^.]+$/, '')}.pdf` }], message: 'Arquivo textual convertido em PDF.' };
  }
  if (kind === 'docx' && outputFormat === 'pdf') return docxToPdf(files[0]);
  if (kind === 'xlsx' && outputFormat === 'pdf') return xlsxToPdf(files[0]);
  if (files.length > 1 && outputFormat === 'pdf') {
    const pdfs = files.filter((file) => inferInputKind(file) === 'pdf');
    if (pdfs.length === files.length) {
      const blob = await mergePdfs(files);
      return { downloads: [{ blob, filename: 'pdf-mesclado.pdf' }], message: 'PDFs mesclados com sucesso.' };
    }
    const blob = await imageFilesToPdf(files);
    return { downloads: [{ blob, filename: 'arquivo-composto.pdf' }], message: 'Arquivos múltiplos convertidos em PDF.' };
  }
  if (kind === 'image' && outputFormat === 'pdf' && files.length > 1) {
    const blob = await imageFilesToPdf(files);
    return { downloads: [{ blob, filename: 'imagens.pdf' }], message: 'Múltiplas imagens convertidas em um único PDF.' };
  }
  if (kind === 'text' && files[0].name.match(/\.(md|markdown)$/i) && outputFormat === 'pdf') return markdownToPdf(files[0]);
  if (kind === 'text' && files[0].name.match(/\.html?$/i) && outputFormat === 'pdf') return htmlToPdf(files[0]);
  return { downloads: [], message: 'Combinação de arquivo e formato não suportada nesta versão.' };
}

export async function downloadConversionResult(result: ConversionResult): Promise<void> {
  for (const item of result.downloads) {
    await downloadBlob(item.blob, item.filename);
  }
}

export function describeFile(file: File): string {
  return `${fileIcon(inferInputKind(file))} ${file.name}`;
}
