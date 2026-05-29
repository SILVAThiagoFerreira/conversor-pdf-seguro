import { useState } from 'react';

import { downloadBlob } from '../utils/download';
import { extractPages, mergePdfs, removePages, reorderPages, rotatePages, splitPdfByPageRanges, type PageTransform } from '../services/pdfService';

type Props = {
  files: File[];
  onStatus: (value: string) => void;
  onToast: (value: { kind: 'success' | 'error' | 'info'; message: string } | null) => void;
};

export default function PdfToolsPanel({ files, onStatus, onToast }: Props) {
  const [range, setRange] = useState('1-2');
  const [pages, setPages] = useState('2');
  const [order, setOrder] = useState('1,2,3');
  const [rotate, setRotate] = useState('90');

  const pdfs = files.filter((file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'));
  const primaryPdf = pdfs[0];

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
      onToast({ kind: 'success', message: 'Operação PDF concluída localmente.' });
    } catch {
      onToast({ kind: 'error', message: 'Não foi possível concluir a operação PDF.' });
    }
  };

  return (
    <div className="tools-stack">
      <div className="tool-card">
        <div className="tool-card-header">
          <strong>Mesclar PDFs</strong>
          <span>Combine vários PDFs em um arquivo único.</span>
        </div>
        <button
          className="tool-button"
          type="button"
          disabled={pdfs.length < 2}
          onClick={() =>
            run(async () => {
              const blob = await mergePdfs(pdfs);
              await downloadBlob(blob, 'pdf-mesclado.pdf');
              onStatus('PDFs mesclados.');
            })
          }
        >
          Mesclar
        </button>
      </div>

      <div className="tool-card">
        <div className="tool-card-header">
          <strong>Dividir PDF</strong>
          <span>Informe intervalos como 1-2,4-5.</span>
        </div>
        <label className="field">
          <span>Intervalos</span>
          <input value={range} onChange={(event) => setRange(event.target.value)} placeholder="Ex.: 1-2,4-5" />
        </label>
        <button
          className="tool-button"
          type="button"
          disabled={!primaryPdf}
          onClick={() =>
            run(async () => {
              if (!primaryPdf) return;
              const outputs = await splitPdfByPageRanges(primaryPdf, range);
              for (let index = 0; index < outputs.length; index += 1) {
                await downloadBlob(outputs[index], `divisao-${index + 1}.pdf`);
              }
              onStatus('PDF dividido por intervalo.');
            })
          }
        >
          Dividir
        </button>
      </div>

      <div className="tool-card">
        <div className="tool-card-header">
          <strong>Extrair ou remover páginas</strong>
          <span>Use uma lista simples de páginas, ex.: 1,3,5.</span>
        </div>
        <label className="field">
          <span>Páginas</span>
          <input value={pages} onChange={(event) => setPages(event.target.value)} placeholder="Ex.: 1,3,5" />
        </label>
        <div className="tool-actions-grid">
          <button
            className="tool-button"
            type="button"
            disabled={!primaryPdf}
            onClick={() =>
              run(async () => {
                if (!primaryPdf) return;
                const parsed = pages.split(',').map((value) => Number(value.trim())).filter(Boolean);
                const blob = await extractPages(primaryPdf, parsed);
                await downloadBlob(blob, 'paginas-extraidas.pdf');
                onStatus('Páginas extraídas.');
              })
            }
          >
            Extrair
          </button>
          <button
            className="tool-button tool-button-secondary"
            type="button"
            disabled={!primaryPdf}
            onClick={() =>
              run(async () => {
                if (!primaryPdf) return;
                const parsed = pages.split(',').map((value) => Number(value.trim())).filter(Boolean);
                const blob = await removePages(primaryPdf, parsed);
                await downloadBlob(blob, 'paginas-removidas.pdf');
                onStatus('Páginas removidas.');
              })
            }
          >
            Remover
          </button>
        </div>
      </div>

      <div className="tool-card">
        <div className="tool-card-header">
          <strong>Rotacionar e reordenar</strong>
          <span>Ferramentas rápidas para ajuste de páginas.</span>
        </div>
        <label className="field">
          <span>Rotação da página 1</span>
          <input value={rotate} onChange={(event) => setRotate(event.target.value)} placeholder="90" />
        </label>
        <button
          className="tool-button"
          type="button"
          disabled={!primaryPdf}
          onClick={() =>
            run(async () => {
              if (!primaryPdf) return;
              const transforms: PageTransform[] = [{ index: 1, rotate: Number(rotate) as 0 | 90 | 180 | 270 }];
              const blob = await rotatePages(primaryPdf, transforms);
              await downloadBlob(blob, 'pdf-rotacionado.pdf');
              onStatus('PDF rotacionado.');
            })
          }
        >
          Rotacionar
        </button>

        <label className="field">
          <span>Nova ordem</span>
          <input value={order} onChange={(event) => setOrder(event.target.value)} placeholder="Ex.: 3,1,2" />
        </label>
        <button
          className="tool-button tool-button-secondary"
          type="button"
          disabled={!primaryPdf}
          onClick={() =>
            run(async () => {
              if (!primaryPdf) return;
              const parsed = order.split(',').map((value) => Number(value.trim())).filter(Boolean);
              const blob = await reorderPages(primaryPdf, parsed);
              await downloadBlob(blob, 'pdf-reordenado.pdf');
              onStatus('PDF reordenado.');
            })
          }
        >
          Reordenar
        </button>
      </div>
    </div>
  );
}
