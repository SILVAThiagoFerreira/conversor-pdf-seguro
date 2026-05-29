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
import { validateFiles } from './services/fileValidationService';
import { convertFiles, downloadConversionResult, describeFile } from './services/conversionService';
import { getSecurityMessage, isLargeFile } from './services/securityService';
import { inferInputKind, OUTPUT_FORMATS, type OutputFormat } from './utils/fileTypes';
import { revokeAllObjectUrls } from './utils/blobCleanup';

type ToastState = { kind: 'success' | 'error' | 'info'; message: string } | null;

export default function App() {
  const [files, setFiles] = useState<File[]>([]);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('pdf');
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Aguardando arquivos.');
  const [toast, setToast] = useState<ToastState>(null);
  const [resultNotice, setResultNotice] = useState<string>('');
  const [experimentalNotice, setExperimentalNotice] = useState<string>('');
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    workerRef.current = new Worker(new URL('./workers/pdfWorker.ts', import.meta.url), { type: 'module' });
    return () => {
      workerRef.current?.terminate();
      revokeAllObjectUrls();
    };
  }, []);

  const pdfFiles = useMemo(() => files.filter((file) => inferInputKind(file) === 'pdf'), [files]);
  const largeFileWarning = useMemo(() => files.some(isLargeFile), [files]);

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
    try {
      const result = await convertFiles(files, outputFormat);
      setProgress(76);
      if (result.experimental) setExperimentalNotice('Conversão experimental: a formatação pode variar.');
      if (result.extraNotice) setResultNotice(result.extraNotice);
      await downloadConversionResult(result);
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
    revokeAllObjectUrls();
    setToast({ kind: 'info', message: 'Arquivos descartados da sessão.' });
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
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="eyebrow">Conversão segura para documentos internos</p>
            <h1>Conversor PDF Seguro</h1>
            <p className="lead">Converta PDFs e arquivos localmente, sem enviar seus dados para servidores.</p>
            <p className="security-line">{getSecurityMessage()}</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#converter">Selecionar arquivos</a>
              <a className="btn btn-secondary" href="#seguranca">Ver segurança</a>
            </div>
          </div>
          <div className="hero-cards">
            {['PDF para PNG', 'Imagens para PDF', 'Mesclar PDFs', 'TXT para PDF'].map((item) => (
              <div className="mini-card" key={item}>
                <strong>{item}</strong>
                <span>Processamento 100% local</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-grid" id="converter">
          <div className="panel">
            <h2>Área de Conversão</h2>
            <p className="muted">1. Escolher arquivo  2. Escolher formato ou ferramenta  3. Converter e baixar</p>
            <FileDropzone onFilesSelected={onFilesSelected} />
            <div className="panel-row">
              <FormatSelector value={outputFormat} options={OUTPUT_FORMATS} onChange={setOutputFormat} />
              <button className="btn btn-danger" type="button" onClick={clearSession}>Limpar arquivos da sessão</button>
            </div>
            <FileList files={files} />
            <ProgressBar progress={progress} label={status} />
            {largeFileWarning && <p className="warning">Arquivo grande detectado. O navegador pode usar mais memória durante a conversão.</p>}
            {experimentalNotice && <p className="warning">{experimentalNotice}</p>}
            {resultNotice && <p className="warning">{resultNotice}</p>}
            <ConversionPanel busy={busy} onConvert={handleConvert} onDownload={handleConvert} onClear={clearSession} />
          </div>

          <div className="panel">
            <h2>Ferramentas PDF</h2>
            <PdfToolsPanel files={pdfFiles} onStatus={setStatus} onToast={setToast} />
          </div>
        </section>

        <section className="panel-grid" id="seguranca">
          <div className="panel">
            <h2>Segurança</h2>
            <SecurityNotice />
          </div>
          <div className="panel">
            <h2>Capacidades</h2>
            <ul className="capabilities">
              <li>PDF para PNG, JPG, TXT, ZIP e PDFs divididos</li>
              <li>Imagens, TXT, CSV, JSON, Markdown e HTML para PDF</li>
              <li>DOCX e XLSX para PDF em modo experimental</li>
              <li>Mesclar, dividir, extrair, remover, rotacionar e reordenar páginas</li>
            </ul>
            <p className="muted">Limitações honestas: PDFs escaneados podem não gerar texto sem OCR; DOCX/XLSX podem variar de formatação; arquivos grandes podem consumir mais memória.</p>
            <p className="muted">Sem servidores, sem banco de dados, sem rastreamento.</p>
          </div>
        </section>
      </main>
      <Footer />
      {toast && <Toast kind={toast.kind} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
