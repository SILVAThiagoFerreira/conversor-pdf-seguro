import type { OutputFormat } from '../utils/fileTypes';

type Props = {
  value: OutputFormat;
  options: readonly OutputFormat[];
  onChange: (value: OutputFormat) => void;
};

export default function FormatSelector({ value, options, onChange }: Props) {
  return (
    <label className="field">
      <span>Formato de saída</span>
      <select value={value} onChange={(event) => onChange(event.target.value as OutputFormat)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
