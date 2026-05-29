import { fileIcon, humanFileSize, inferInputKind } from '../utils/fileTypes';

type Props = {
  files: File[];
};

export default function FileList({ files }: Props) {
  if (files.length === 0) {
    return <p className="muted">Nenhum arquivo carregado ainda.</p>;
  }

  return (
    <ul className="file-list">
      {files.map((file) => {
        const kind = inferInputKind(file);
        return (
          <li key={`${file.name}-${file.size}`}>
            <span className="file-badge">{fileIcon(kind)}</span>
            <div>
              <strong>{file.name}</strong>
              <p>{humanFileSize(file.size)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
