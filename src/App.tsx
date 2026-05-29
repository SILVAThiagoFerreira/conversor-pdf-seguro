import { useEffect, useMemo, useRef, useState } from 'react';

import Header from './components/Header';
import Footer from './components/Footer';
import FileDropzone from './components/FileDropzone';
import ConversionPanel from './components/ConversionPanel';
import FileList from './components/FileList';
import SecurityNotice from './components/SecurityNotice';
import PdfToolsPanel from './components/PdfToolsPanel';
import ProgressBar from './components/ProgressBar';
import FormatSelector from './components/FormatSelector';
import Toast from './components/Toast';
import PreviewPane from './components/PreviewPane';
import { validateFiles } from './services/fileValidationService';
import { convertFiles, downloadConversionResult, describeFile } from './services/conversionService';
import { getSecurityMessage, isLargeFile } from './services/securityService';
import { inferInputKind, OUTPUT_FORMATS, type OutputFormat } from './utils/fileTypes';
import { createObjectUrl, revokeAllObjectUrls, revokeObjectUrl } from './utils/blobCleanup';

type ToastState = { kind: 'success' | 'error' | 'info'; message: string } | null;
type DownloadItem = { blob: Blob; filename: string } | null;
type PreviewState = { kind: 'none' | 'pdf' | 'image' | 'text'; title: string; src?: string; text?: string };

export default function App() {
  const [files, setFiles] = useState<File[]>([]);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('pdf');
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Aguardando arquivos.');
  const [toast, setToast] = useState<ToastState>(null);
  const [resultNotice, setResultNotice] = useState<string>('');
  const [experimentalNotice, setExperimentalNotice] = useState<string>('');
  const [lastResult, setLastResult] = useState<DownloadItem>(null);
  const [preview, setPreview] = useState<PreviewState>({ kind: 'none', title: 'Nenhuma pré-visualização carregada' });
  const workerRef = useRef<Worker | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    workerRef.current = new Worker(new URL('./workers/pdfWorker.ts', import.meta.url), { type: 'module' });
    return () => {
      workerRef.current?.terminate();
      revokeAllObjectUrls();
    };
  }, []);

  const pdfFiles = useMemo(() => files.filter((file) => inferInputKind(file) === 'pdf'), [files]);
  const largeFileWarning = useMemo(() => files.some(isLargeFile), [files]);

  useEffect(() => {
    const selected = files[0];
    if (!selected) {
      revokeObjectUrl(previewUrlRef.current);
      previewUrlRef.current = null;
      setPreview({ kind: 'none', title: 'Nenhuma pré-visualização carregada' });
      return;
    }

    const kind = inferInputKind(selected);
    const url = createObjectUrl(selected);
    revokeObjectUrl(previewUrlRef.current);
    previewUrlRef.current = url;

    if (kind === 'pdf') {
      setPreview({ kind: 'pdf', title: selected.name, src: url });
      return;
    }
    if (kind === 'image') {
      setPreview({ kind: 'image', title: selected.name, src: url });
      return;
    }
    selected.text().then((text) => {
      setPreview({ kind: 'text', title: selected.name, text: text.slice(0, 4000) });
    });
  }, [files]);

  useEffect(() => {
    if (!lastResult) return;
    const url = createObjectUrl(lastResult.blob);
    setPreview((current) => {
      const title = `Resultado: ${lastResult.filename}`;
      if (lastResult.blob.type.startsWith('application/pdf')) {
        return { kind: 'pdf', title, src: url };
      }
      if (lastResult.blob.type.startsWith('image/')) {
        return { kind: 'image', title, src: url };
      }
      return { kind: 'text', title, text: '' };
    });
    return () => revokeObjectUrl(url);
  }, [lastResult]);

  const onFilesSelected = (incoming: File[]) => {
    const validation = validateFiles(incoming);
    if (!validation.valid) {
      setToast({ kind: 'error', message: validation.reason ?? 'Arquivo inválido.' });
      return;
    }
    setFiles((current) => [...current, ...incoming].slice(0, 12));
    setStatus(`${incoming.length} arquivo(s) adicionado(s) para processamento local.`);
    setToast({ kind: 'info', message: 'Arquivos carregados em memória temporária.' });
  };

  const handleConvert = async () => {
    if (files.length === 0) {
      setToast({ kind: 'error', message: 'Adicione arquivos antes de converter.' });
      return;
    }
    setBusy(true);
    setProgress(12);
    setExperimentalNotice('');
    setResultNotice('');
    setLastResult(null);
    try {
      const result = await convertFiles(files, outputFormat);
      setProgress(76);
      if (result.experimental) setExperimentalNotice('Conversão experimental: a formatação pode variar.');
      if (result.extraNotice) setResultNotice(result.extraNotice);
      setLastResult(result.downloads[0] ?? null);
      setProgress(100);
      setStatus(result.message);
      setToast({ kind: 'success', message: result.message });
    } catch {
      setToast({ kind: 'error', message: 'Falha ao converter. Verifique o tipo do arquivo e tente novamente.' });
      setStatus('Erro durante o processamento local.');
    } finally {
      setTimeout(() => setProgress(0), 1200);
      setBusy(false);
    }
  };

  const clearSession = () => {
    setFiles([]);
    setProgress(0);
    setBusy(false);
    setStatus('Sessão limpa. Nenhum arquivo permanece em memória.');
    setResultNotice('');
    setExperimentalNotice('');
    setLastResult(null);
    setPreview({ kind: 'none', title: 'Nenhuma pré-visualização carregada' });
    revokeAllObjectUrls();
    setToast({ kind: 'info', message: 'Arquivos descartados da sessão.' });
  };

  const handleDownload = async () => {
    if (!lastResult) {
      setToast({ kind: 'info', message: 'Converta um arquivo primeiro para liberar o download.' });
      return;
    }
    await downloadConversionResult({ downloads: [lastResult], message: 'Download concluído.' });
    setToast({ kind: 'success', message: 'Arquivo baixado.' });
  };

  const handleWorkerInspect = async (file: File) => {
    if (!workerRef.current || inferInputKind(file) !== 'pdf') return;
    const buffer = await file.arrayBuffer();
    workerRef.current.onmessage = (event: MessageEvent<{ type: string; pages?: number; text?: string; message?: string }>) => {
      if (event.data.type === 'inspect') {
        setStatus(`PDF carregado com ${event.data.pages ?? 0} página(s).`);
      }
    };
    workerRef.current.postMessage({ type: 'inspect', fileBuffer: buffer }, [buffer]);
  };

  useEffect(() => {
    if (files[0]) void handleWorkerInspect(files[0]);
  }, [files]);

  return (
    <div className="app-shell">
      <Header />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Processamento 100% local</p>
            <h1>Conversor PDF Seguro</h1>
            <p className="lead">Converta PDFs e arquivos localmente, com uma interface corporativa, clara e preparada para uso interno.</p>
            <p className="security-line">{getSecurityMessage()}</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#converter">Selecionar arquivos</a>
            </div>
          </div>
          <div className="hero-cards">
            {[
              ['PDF para PNG', 'Exportação de páginas em imagem com processamento local.'],
              ['Imagens para PDF', 'Combine imagens em um PDF limpo e compartilhável.'],
              ['Mesclar PDFs', 'Junte documentos em uma única saída organizada.'],
              ['TXT para PDF', 'Transforme texto em PDF formatado no navegador.']
            ].map(([item, description]) => (
              <div className="mini-card" key={item}>
                <strong>{item}</strong>
                <span>{description}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-grid" id="converter">
          <div className="panel">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Fluxo em 3 passos</p>
                <h2>Área de Conversão</h2>
              </div>
              <p className="muted">Escolha os arquivos, defina a saída e processe tudo no navegador, sem upload.</p>
            </div>
            <FileDropzone onFilesSelected={onFilesSelected} />
            <div className="control-grid">
              <FormatSelector value={outputFormat} options={OUTPUT_FORMATS} onChange={setOutputFormat} />
              <button className="btn btn-danger" type="button" onClick={clearSession}>Limpar sessão</button>
            </div>
            <div className="info-strip">
              <span>Arquivos carregados: {files.length}</span>
              <span>PDFs na sessão: {pdfFiles.length}</span>
            </div>
            <div className="conversion-layout">
              <div className="conversion-main">
                <FileList files={files} />
                <ProgressBar progress={progress} label={status} />
                {largeFileWarning && <p className="warning">Arquivo grande detectado. O navegador pode usar mais memória durante a conversão.</p>}
                {experimentalNotice && <p className="warning">{experimentalNotice}</p>}
                {resultNotice && <p className="warning">{resultNotice}</p>}
                <ConversionPanel busy={busy} onConvert={handleConvert} onDownload={handleDownload} onClear={clearSession} canDownload={Boolean(lastResult)} />
              </div>
              <PreviewPane source={preview} />
            </div>
          </div>

          <div className="panel">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Ferramentas do arquivo</p>
                <h2>Ferramentas PDF</h2>
              </div>
              <p className="muted">Use apenas com PDFs já carregados na sessão local.</p>
            </div>
            <PdfToolsPanel files={pdfFiles} onStatus={setStatus} onToast={setToast} />
          </div>
        </section>

        <section className="panel-grid" id="seguranca">
          <div className="panel">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Privacidade</p>
                <h2>Segurança</h2>
              </div>
            </div>
            <SecurityNotice />
          </div>
          <div className="panel">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Recursos</p>
                <h2>Capacidades</h2>
              </div>
            </div>
            <ul className="capabilities">
              <li>PDF para PNG, JPG, TXT e ZIP de imagens</li>
              <li>Imagens, TXT, CSV, JSON, Markdown e HTML para PDF</li>
              <li>DOCX e XLSX para PDF em modo experimental</li>
              <li>Mesclar, dividir, extrair, remover, rotacionar e reordenar páginas</li>
            </ul>
            <p className="muted">Limitações honestas: PDFs escaneados podem não gerar texto sem OCR; DOCX/XLSX podem variar de formatação; arquivos grandes podem consumir mais memória.</p>
            <p className="muted">Sem servidores, sem banco de dados, sem cookies e sem rastreamento.</p>
          </div>
        </section>
      </main>
      <Footer />
      {toast && <Toast kind={toast.kind} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
