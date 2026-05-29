/// <reference lib="webworker" />

import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

type WorkerRequest =
  | { type: 'inspect'; fileBuffer: ArrayBuffer }
  | { type: 'text'; fileBuffer: ArrayBuffer };

type WorkerResponse =
  | { type: 'inspect'; pages: number }
  | { type: 'text'; text: string }
  | { type: 'error'; message: string };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  try {
    const data = event.data.fileBuffer;
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    if (event.data.type === 'inspect') {
      const response: WorkerResponse = { type: 'inspect', pages: pdf.numPages };
      self.postMessage(response);
      return;
    }
    let text = '';
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      text += `${content.items.map((item) => ('str' in item ? item.str : '')).join(' ')}\n`;
    }
    self.postMessage({ type: 'text', text } satisfies WorkerResponse);
  } catch (error) {
    self.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'Falha no worker.' } satisfies WorkerResponse);
  }
};

export {};
