export default function Header() {
  return (
    <header className="site-header">
      <div className="brand">
        <img src="/Enaex Brasil.png" alt="Enaex Brasil" className="brand-logo" />
        <div>
          <strong>Conversor PDF Seguro</strong>
          <span>Ambiente corporativo local, sem envio de arquivos</span>
        </div>
      </div>
      <nav className="header-nav" aria-label="Seções do site">
        <a href="#home">Home</a>
        <a href="#converter">Conversão</a>
        <a href="#seguranca">Segurança</a>
      </nav>
    </header>
  );
}
