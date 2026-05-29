type Props = {
  busy: boolean;
  onConvert: () => void;
  onDownload: () => void;
  onClear: () => void;
  canDownload: boolean;
};

export default function ConversionPanel({ busy, onConvert, onDownload, onClear, canDownload }: Props) {
  return (
    <div className="action-row action-row-primary">
      <button className="btn btn-primary" type="button" onClick={onConvert} disabled={busy}>
        {busy ? 'Processando...' : 'Converter localmente'}
      </button>
      <button className="btn btn-secondary" type="button" onClick={onDownload} disabled={busy || !canDownload}>
        Baixar
      </button>
      <button className="btn btn-danger" type="button" onClick={onClear}>
        Limpar arquivos da sessão
      </button>
    </div>
  );
}
