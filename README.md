# Conversor PDF Seguro

Site estático em Vite + React + TypeScript para conversão local de arquivos, com foco em privacidade e uso corporativo.

## Princípios de segurança

- Processamento 100% local
- Nenhum arquivo é enviado para servidores
- Sem backend, sem banco de dados, sem cookies e sem analytics
- Sem armazenamento permanente de arquivos em `localStorage`, `sessionStorage` ou `IndexedDB`
- URLs Blob são revogadas após o uso

## Funcionalidades

- PDF para PNG, JPG, TXT, ZIP de imagens e otimização básica
- Imagens para PDF
- TXT, CSV, JSON, Markdown e HTML sanitizado para PDF
- DOCX para PDF em modo experimental
- XLSX para PDF em modo experimental
- Mesclar, dividir, extrair, remover, rotacionar e reordenar páginas de PDF
- Interface responsiva com identidade visual inspirada na Enaex

## Limitações honestas

- PDFs escaneados podem não gerar texto sem OCR local
- DOCX e XLSX podem apresentar variações de formatação
- Arquivos grandes podem consumir muita memória do navegador
- A conversão avançada para documentos editáveis não é prometida como perfeita

## Instalação

```bash
npm install
```

## Desenvolvimento

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Preview do build

```bash
npm run preview
```

## Deploy no GitHub Pages

O projeto já está configurado com `base: './'` no `vite.config.ts`, então o build funciona como site estático.

### Deploy manual

```bash
npm run deploy
```

Esse comando gera o build e publica a pasta `dist` via `gh-pages`.

### Deploy automático

Use o workflow em `.github/workflows/deploy.yml` para publicar no GitHub Pages a cada push na branch principal.

## Ativos visuais

Os arquivos da pasta `VISUAL/` foram copiados para `public/` para uso local no app e no deploy estático.

## Estrutura principal

- `src/App.tsx`
- `src/components/*`
- `src/services/*`
- `src/workers/pdfWorker.ts`
- `src/styles/*`

## Observação sobre segurança

Este projeto não possui chamadas de rede para upload de arquivos, APIs externas ou scripts CDN no runtime do app.
