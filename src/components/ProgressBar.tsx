type Props = {
  progress: number;
  label: string;
};

export default function ProgressBar({ progress, label }: Props) {
  return (
    <div className="progress-wrap" aria-live="polite">
      <div className="progress-label">
        <span>{label}</span>
        <span>{progress}%</span>
      </div>
      <div className="progress-bar" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
