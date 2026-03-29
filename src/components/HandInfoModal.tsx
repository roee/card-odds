import { HandInfo, TOTAL_COMBINATIONS } from '@/lib/poker';
import { X } from 'lucide-react';

interface HandInfoModalProps {
  info: HandInfo;
  onClose: () => void;
}

const HandInfoModal = ({ info, onClose }: HandInfoModalProps) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
      <div
        className="relative bg-card border border-border rounded-lg max-w-lg w-full max-h-[80vh] overflow-y-auto p-5 sm:p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 rounded-md bg-secondary hover:bg-muted text-foreground transition-colors"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <h2 className="font-display text-xl font-bold text-primary mb-4">{info.label}</h2>

        <Section title="Definition">{info.definition}</Section>
        {info.etymology && <Section title="Etymology">{info.etymology}</Section>}

        <Section title="Statistics">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Stat label="Total such hands" value={info.totalCombinations.toLocaleString()} />
            <Stat label={`Out of ${TOTAL_COMBINATIONS.toLocaleString()}`} value={`${(info.probability * 100).toFixed(4)}%`} />
            <Stat label="Expected frequency" value={`1 in ${info.oneIn.toLocaleString()}`} />
          </div>
        </Section>

        <Section title="How is this calculated?">{info.explanation}</Section>
      </div>
    </div>
  );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mb-4">
    <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-1 font-display">{title}</h3>
    <div className="text-sm leading-relaxed text-secondary-foreground">{children}</div>
  </div>
);

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="bg-secondary rounded p-2">
    <div className="text-muted-foreground text-xs">{label}</div>
    <div className="text-primary font-semibold">{value}</div>
  </div>
);

export default HandInfoModal;
