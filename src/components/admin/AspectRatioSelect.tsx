import {
  ASPECT_RATIO_OPTIONS,
  isValidAspectRatio,
  type AspectRatioOption,
} from "../../utils/aspectRatio";

interface AspectRatioSelectProps {
  id?: string;
  value: AspectRatioOption | undefined;
  defaultLabel?: string;
  disabled?: boolean;
  label?: string;
  compact?: boolean;
  onChange: (next: AspectRatioOption | undefined) => void;
}

export default function AspectRatioSelect({
  id,
  value,
  defaultLabel = "Predeterminado de la sección",
  disabled = false,
  label = "Relación de aspecto",
  compact = false,
  onChange,
}: AspectRatioSelectProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className={`block font-medium text-[#4a3728] ${
          compact ? "text-xs text-[#4a3728]/80 mb-1" : "text-sm mb-1.5"
        }`}
      >
        {label}
      </label>
      <select
        id={id}
        disabled={disabled}
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(isValidAspectRatio(raw) ? raw : undefined);
        }}
        className={`w-full rounded-lg border border-[#4a3728]/20 focus:ring-2 focus:ring-[#7a8c35] outline-none bg-[#f5f2e8]/30 text-sm ${
          compact ? "px-3 py-2" : "px-3.5 py-2.5"
        }`}
      >
        <option value="">{defaultLabel}</option>
        {ASPECT_RATIO_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
