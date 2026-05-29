type Props = {
  busy: boolean;
  onConvert: () => void;
  onDownload: () => void;
  onClear: () => void;
};

export default function ConversionPanel({ busy, onConvert, onDownload, onClear }: Props) {
  return (
    <div className="action-row">
      <button className="btn btn-primary" type="button" onClick={onConvert} disabled={busy}>
        {busy ? 'Processando...' : 'Converter'}
      </button>
      <button className="btn btn-secondary" type="button" onClick={onDownload} disabled={busy}>
        Baixar
      </button>
      <button className="btn btn-danger" type="button" onClick={onClear}>
        Limpar sessão
      </button>
    </div>
  );
}
