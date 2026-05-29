type PreviewSource = {
  kind: 'none' | 'pdf' | 'image' | 'text';
  title: string;
  src?: string;
  text?: string;
};

type Props = {
  source: PreviewSource;
};

export default function PreviewPane({ source }: Props) {
  return (
    <section className="preview-card" aria-label="Visualização em tempo real">
      <div className="preview-header">
        <div>
          <p className="section-kicker">Tempo real</p>
          <h2>Visualização</h2>
        </div>
        <span className="preview-title">{source.title}</span>
      </div>

      {source.kind === 'none' && (
        <div className="preview-empty">
          <strong>Nenhum arquivo para pré-visualizar</strong>
          <span>Selecione um arquivo para ver o conteúdo ou a saída gerada.</span>
        </div>
      )}

      {source.kind === 'pdf' && source.src && <iframe className="preview-frame" title="Pré-visualização do PDF" src={source.src} />}
      {source.kind === 'image' && source.src && <img className="preview-image" src={source.src} alt="Pré-visualização do arquivo" />}
      {source.kind === 'text' && <pre className="preview-text">{source.text ?? ''}</pre>}
    </section>
  );
}
