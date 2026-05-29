import { useRef } from 'react';

type Props = {
  onFilesSelected: (files: File[]) => void;
};

export default function FileDropzone({ onFilesSelected }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = (list: FileList | null) => {
    if (!list) return;
    onFilesSelected(Array.from(list));
  };

  return (
    <div
      className="dropzone"
      role="button"
      tabIndex={0}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        handleFiles(event.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => event.key === 'Enter' && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json,.md,.markdown,.html,.htm,.docx,.xlsx"
        onChange={(event) => handleFiles(event.target.files)}
      />
      <strong>Arraste e solte arquivos aqui</strong>
      <span>ou clique para selecionar arquivos locais</span>
    </div>
  );
}
