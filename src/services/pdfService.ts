import { PDFDocument, PDFName, StandardFonts, degrees, rgb } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';

import JSZip from 'jszip';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

export type PageTransform = {
  index: number;
  rotate?: 0 | 90 | 180 | 270;
};

async function loadPdfBytes(file: File | Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

function toBlobPart(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function loadPdfDocument(file: File | Blob): Promise<PDFDocumentProxy> {
  const data = await file.arrayBuffer();
  return pdfjsLib.getDocument({ data }).promise;
}

export async function pdfToPageImages(file: File, scale = 1.6): Promise<Blob[]> {
  const pdf = await loadPdfDocument(file);
  const images: Blob[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D indisponível.');
    }
    await page.render({ canvasContext: context, viewport }).promise;
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Falha ao gerar imagem.'))), 'image/png');
    });
    images.push(blob);
  }
  return images;
}

export async function pdfToText(file: File): Promise<string> {
  const pdf = await loadPdfDocument(file);
  let text = '';
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => ('str' in item ? item.str : '')).join(' ').trim();
    text += `${pageText}\n\n`;
  }
  return text.trim();
}

export async function mergePdfs(files: File[]): Promise<Blob> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await loadPdfBytes(file));
    const copied = await merged.copyPages(source, source.getPageIndices());
    copied.forEach((page) => merged.addPage(page));
  }
  return new Blob([toBlobPart(await merged.save())], { type: 'application/pdf' });
}

export async function splitPdfByPageRanges(file: File, ranges: string): Promise<Blob[]> {
  const source = await PDFDocument.load(await loadPdfBytes(file));
  const total = source.getPageCount();
  const normalized = ranges
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  const outputs: Blob[] = [];
  for (const entry of normalized) {
    const [startRaw, endRaw] = entry.split('-').map((part) => part.trim());
    const start = Number(startRaw);
    const end = endRaw ? Number(endRaw) : start;
    const target = await PDFDocument.create();
    const pageIndices = [];
    for (let page = Math.max(1, start); page <= Math.min(total, end); page += 1) {
      pageIndices.push(page - 1);
    }
    const copied = await target.copyPages(source, pageIndices);
    copied.forEach((page) => target.addPage(page));
    outputs.push(new Blob([toBlobPart(await target.save())], { type: 'application/pdf' }));
  }
  return outputs;
}

export async function extractPages(file: File, pages: number[]): Promise<Blob> {
  const source = await PDFDocument.load(await loadPdfBytes(file));
  const target = await PDFDocument.create();
  const copied = await target.copyPages(source, pages.map((page) => page - 1));
  copied.forEach((page) => target.addPage(page));
  return new Blob([toBlobPart(await target.save())], { type: 'application/pdf' });
}

export async function removePages(file: File, pagesToRemove: number[]): Promise<Blob> {
  const source = await PDFDocument.load(await loadPdfBytes(file));
  const target = await PDFDocument.create();
  const removeSet = new Set(pagesToRemove.map((page) => page - 1));
  const keep = source.getPageIndices().filter((pageIndex) => !removeSet.has(pageIndex));
  const copied = await target.copyPages(source, keep);
  copied.forEach((page) => target.addPage(page));
  return new Blob([toBlobPart(await target.save())], { type: 'application/pdf' });
}

export async function rotatePages(file: File, transforms: PageTransform[]): Promise<Blob> {
  const pdf = await PDFDocument.load(await loadPdfBytes(file));
  for (const transform of transforms) {
    const page = pdf.getPage(transform.index - 1);
    if (page && transform.rotate) {
      const existing = page.getRotation().angle;
      page.setRotation(degrees((existing + transform.rotate) % 360));
    }
  }
  return new Blob([toBlobPart(await pdf.save())], { type: 'application/pdf' });
}

export async function reorderPages(file: File, order: number[]): Promise<Blob> {
  const source = await PDFDocument.load(await loadPdfBytes(file));
  const target = await PDFDocument.create();
  const copied = await target.copyPages(source, order.map((page) => page - 1));
  copied.forEach((page) => target.addPage(page));
  return new Blob([toBlobPart(await target.save())], { type: 'application/pdf' });
}

export async function optimizePdf(file: File): Promise<Blob> {
  const source = await PDFDocument.load(await loadPdfBytes(file));
  source.setTitle(source.getTitle() ?? 'PDF otimizado');
  source.catalog.set(PDFName.of('Lang'), PDFName.of('pt-BR'));
  return new Blob([toBlobPart(await source.save({ useObjectStreams: true, addDefaultPage: false }))], { type: 'application/pdf' });
}

async function createTextPdf(content: string, title: string): Promise<Blob> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontSize = 10;
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 36;
  let page = pdf.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;
  const lines = content.split(/\r?\n/);
  const maxLineLength = 95;
  page.drawText(title, { x: margin, y, size: 14, font, color: rgb(0.69, 0.08, 0.1) });
  y -= 24;
  for (const rawLine of lines) {
    const safeLine = rawLine.replace(/\t/g, '    ');
    const wrapped = safeLine.match(new RegExp(`.{1,${maxLineLength}}`, 'g')) ?? [''];
    for (const line of wrapped) {
      if (y < margin) {
        page = pdf.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
      page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.16, 0.18, 0.2) });
      y -= 14;
    }
    y -= 4;
  }
  return new Blob([toBlobPart(await pdf.save())], { type: 'application/pdf' });
}

export async function imageFilesToPdf(files: File[]): Promise<Blob> {
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const isJpeg = file.type === 'image/jpeg' || file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg');
    const image = isJpeg ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
    const { width, height } = image.scale(1);
    const page = pdf.addPage([width, height]);
    page.drawImage(image, { x: 0, y: 0, width, height });
  }
  return new Blob([toBlobPart(await pdf.save())], { type: 'application/pdf' });
}

export async function textLikeToPdf(file: File, kind: 'txt' | 'csv' | 'json' | 'md' | 'html'): Promise<Blob> {
  const raw = await file.text();
  let content = raw;
  if (kind === 'html') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(raw, 'text/html');
    content = doc.body.textContent ?? '';
  }
  return createTextPdf(content, file.name);
}

export async function pdfToZipOfImages(file: File): Promise<Blob> {
  const images = await pdfToPageImages(file);
  if (images.length === 1) {
    return images[0];
  }
  const zip = new JSZip();
  for (let index = 0; index < images.length; index += 1) {
    zip.file(`page-${index + 1}.png`, images[index]);
  }
  return zip.generateAsync({ type: 'blob' });
}

export async function pdfToJpgImages(file: File): Promise<Blob[]> {
  const pdf = await loadPdfDocument(file);
  const outputs: Blob[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1.6 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D indisponível.');
    await page.render({ canvasContext: context, viewport }).promise;
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => (result ? resolve(result) : reject(new Error('Falha ao gerar JPEG.'))), 'image/jpeg', 0.92);
    });
    outputs.push(blob);
  }
  return outputs;
}

export async function pdfToPngZip(file: File): Promise<Blob> {
  const images = await pdfToPageImages(file);
  const zip = new JSZip();
  images.forEach((image, index) => zip.file(`page-${index + 1}.png`, image));
  return zip.generateAsync({ type: 'blob' });
}

export async function pdfToTextWithWarning(file: File): Promise<{ text: string; likelyScanned: boolean }> {
  const text = await pdfToText(file);
  return { text, likelyScanned: text.length < 20 };
}
