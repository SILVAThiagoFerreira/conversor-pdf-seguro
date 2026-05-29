export default function SecurityNotice() {
  return (
    <div className="security-card">
      <p className="security-strong">Processamento 100% local.</p>
      <ul>
        <li>Nenhum arquivo é enviado para servidores.</li>
        <li>Sem backend, sem banco de dados, sem cookies e sem rastreamento.</li>
        <li>Os arquivos são descartados ao limpar a sessão ou fechar a aba.</li>
      </ul>
      <p className="muted">Limitações: PDFs escaneados podem exigir OCR local opcional; DOCX, XLSX e HTML podem ter diferenças de formatação; arquivos grandes podem consumir mais memória.</p>
    </div>
  );
}
