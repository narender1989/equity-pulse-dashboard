import { addToPitch, removeFromPitch } from "@/app/(app)/actions";

export default function PitchButton({ symbol, signalId, pitchId }: { symbol: string; signalId?: number; pitchId?: number }) {
  if (pitchId) {
    return (
      <form action={removeFromPitch}>
        <input type="hidden" name="id" value={pitchId} />
        <button className="btn-secondary !border-green-700 !bg-green-50 !text-green-800" title="Remove from pitch list">✓ In pitch list</button>
      </form>
    );
  }
  return (
    <form action={addToPitch}>
      <input type="hidden" name="symbol" value={symbol} />
      {signalId ? <input type="hidden" name="signal_id" value={signalId} /> : null}
      <button className="btn-secondary">+ Add to pitch</button>
    </form>
  );
}
