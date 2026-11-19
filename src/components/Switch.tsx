import { hapticSelection } from '../lib/haptics';

type Props = {
  label: string;
  on: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
};

export function Switch({ label, on, disabled = false, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={on ? 'switch on' : 'switch'}
      disabled={disabled}
      onClick={() => {
        void hapticSelection();
        onChange(!on);
      }}
    >
      <span className="switch-track">
        <span className="switch-knob" />
      </span>
    </button>
  );
}
