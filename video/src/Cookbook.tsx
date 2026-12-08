import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Voiceover, type NarrationProps } from "./Voiceover";
import "./style.css";
import "./cookbook.css";

export const cookbookSeconds = 23.5;

const silentCues = {
  appCrashAt: 0.37, hookExitAt: 2.72, saveAt: 2.9, savedAt: 4.48,
  handoffAt: 6.76, gatewayAt: 6.95, recordedAt: 7.75, replyBreakAt: 9.23,
  panAt: 11.19, resolveAt: 12.75, foundAt: 13.88, readStatusAt: 15.04,
  statusAt: 16.02, closeAt: 18.23, unresolvedAt: 18.68, reconcileAt: 19.36,
  gatewayBeat: 7.1, recoverBeat: 11.35, closeBeat: 18.3,
};

// Timeline seconds after matching the supplied read, including the lead-in.
const voicedCues: typeof silentCues = {
  appCrashAt: 0.59, hookExitAt: 3.82, saveAt: 3.96, savedAt: 5.39,
  handoffAt: 7.58, gatewayAt: 7.77, recordedAt: 8.92, replyBreakAt: 10.18,
  panAt: 11.72, resolveAt: 12.62, foundAt: 14.58, readStatusAt: 15.66,
  statusAt: 16.56, closeAt: 17.25, unresolvedAt: 18.99, reconcileAt: 20.4,
  gatewayBeat: 8.2, recoverBeat: 11.84, closeBeat: 17.36,
};

const clamps = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.36, 0, 0.18, 1);
const progress = (time: number, from: number, to: number) =>
  interpolate(time, [from, to], [0, 1], { ...clamps, easing: ease });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rise = (p: number, distance = 26) => ({ opacity: p, transform: `translateY(${distance * (1 - p)}px)` });

function Rails({ time, duration, cues }: { time: number; duration: number; cues: typeof silentCues }) {
  const beats = [
    ["Save the ID", 0, cues.gatewayBeat],
    ["Reply lost", cues.gatewayBeat, cues.recoverBeat],
    ["Recover", cues.recoverBeat, cues.closeBeat],
    ["Handle a 404", cues.closeBeat, duration],
  ] as const;
  return <>
    <header className="rail top">
      <div className="identity"><i /> ATUM <span /> PAYMENT COOKBOOK</div>
      <div>ILLUSTRATED EXAMPLE</div>
    </header>
    <footer className="rail bottom">
      {beats.map(([label, start, end]) => (
        <div className={`beat${time >= start && time < end ? " active" : ""}`} key={label}>
          <div className="beat-track">
            <i style={{ width: `${interpolate(time, [start, end], [0, 100], clamps)}%` }} />
          </div>
          {label}
        </div>
      ))}
    </footer>
  </>;
}

export function Cookbook({ narrated, audioFile }: NarrationProps) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const cues = narrated ? voicedCues : silentCues;
  const hookOut = progress(t, cues.hookExitAt, cues.hookExitAt + 0.66);
  const saveIn = progress(t, cues.saveAt, cues.saveAt + 0.72);
  const saveOut = progress(t, cues.handoffAt - 0.11, cues.handoffAt + 0.76);
  const saved = progress(t, cues.savedAt, cues.savedAt + 0.52);
  const handoff = progress(t, cues.handoffAt, cues.handoffAt + 1);
  const gatewayIn = progress(t, cues.gatewayAt, cues.gatewayAt + 0.73);
  const recorded = progress(t, cues.recordedAt, cues.recordedAt + 0.5);
  const replyBreak = progress(t, cues.replyBreakAt, cues.replyBreakAt + 0.34);
  const waitingOut = progress(t, cues.replyBreakAt, cues.replyBreakAt + 0.14);
  const lost = progress(t, cues.replyBreakAt + 0.15, cues.replyBreakAt + 0.38);
  const pan = progress(t, cues.panAt, cues.panAt + 1.09);
  const gatewayOut = progress(t, cues.panAt + 0.03, cues.panAt + 0.66);
  const recoverIn = progress(t, cues.panAt + 0.61, cues.panAt + 1.23);
  const recoverOut = progress(t, cues.closeAt - 0.17, cues.closeAt + 0.34);
  const resolve = progress(t, cues.resolveAt, cues.resolveAt + 0.48);
  const found = progress(t, cues.foundAt, cues.foundAt + 0.36);
  const readStatus = progress(t, cues.readStatusAt, cues.readStatusAt + 0.48);
  const status = progress(t, cues.statusAt, cues.statusAt + 0.38);
  const closeIn = progress(t, cues.closeAt, cues.closeAt + 0.5);
  const closeLine = spring({
    frame: frame - Math.round(cues.unresolvedAt * fps), fps,
    config: { damping: 27, stiffness: 170, mass: 0.88 },
  });
  const closeDetail = progress(t, cues.reconcileAt, cues.reconcileAt + 0.54);

  const storageY = mix(485, 395, saveIn);
  const tokenX = mix(mix(174 - saveOut * 390, 870, handoff), 146, pan);
  const tokenY = mix(mix(storageY + 145, 505, handoff), 390, pan);
  const tokenOpacity = saved * (1 - recoverOut);

  return <AbsoluteFill className="film cookbook-film">
    {narrated && audioFile && <Voiceover file={audioFile} />}
    <div className="stage-lines" />
    <Rails time={t} duration={durationInFrames / fps} cues={cues} />

    {hookOut < 1 && <div className="hook cookbook-hook" style={{
      opacity: 1 - hookOut,
      transform: `translateY(${-hookOut * 112}px)`,
    }}>
      <div className="hook-first">Stablecoin payment sent.</div>
      <div className="hook-second" style={rise(progress(t, cues.appCrashAt, cues.appCrashAt + 0.67))}>Then the app crashes.</div>
    </div>}

    {saveIn > 0 && saveOut < 1 && <>
      <div className="cookbook-save-title" style={{
        opacity: saveIn * (1 - saveOut),
        transform: `translateY(${(1 - saveIn) * 45 - saveOut * 64}px)`,
      }}>
        <div className="label">Before sending</div>
        <div className="recovery-heading">Save the request ID.</div>
      </div>
      <div className="cookbook-attempt" style={{
        opacity: saveIn * (1 - saveOut),
        transform: `translate(${130 - saveOut * 390}px, ${storageY}px)`,
      }}>
        <div className="cookbook-attempt-head">
          <div className="label">Payment attempt</div>
          <div className="label cookbook-saved" style={{ opacity: saved }}>✓ Saved</div>
        </div>
        <div className="cookbook-order" style={{ opacity: saved }}>
          <span>Order reference</span><strong>order 42</strong>
        </div>
        <div className="cookbook-attempt-note">Store both IDs before submit.</div>
      </div>
    </>}

    {gatewayIn > 0 && gatewayOut < 1 && <div className="gateway-shot" style={{
      opacity: gatewayIn * (1 - gatewayOut),
      transform: `translate(${(1 - gatewayIn) * 180 - pan * 720}px, ${-pan * 115}px) scale(${1 + pan * 0.08})`,
    }}>
      <div className="payer">
        <div className="payer-mark cookbook-payer-icon" style={{ opacity: 1 - replyBreak * 0.62 }}>
          <i /><i /><i /><i />
        </div>
        <div className="label">Payer app</div>
        <div className="payer-state status-swap">
          <span style={{ opacity: 1 - waitingOut, transform: `translateY(${-waitingOut * 12}px)` }}>Awaiting reply</span>
          <span style={rise(lost, 12)}>App crashed</span>
        </div>
      </div>
      <div className="gateway">
        <div className="label">Payment gateway</div>
        <div className="gateway-mark"><i /><i /><i /></div>
        <div className="gateway-state" style={rise(recorded, 16)}>Payment recorded</div>
      </div>
      <div className="reply-track">
        <div className="reply-line left" style={{ transform: `scaleX(${1 - replyBreak * 0.08})` }} />
        <div className="reply-line right" style={{ transform: `scaleX(${1 - replyBreak * 0.066})` }} />
        <i className="reply-pulse" style={{
          opacity: recorded * (1 - waitingOut),
          transform: `scale(${1 + 0.2 * Math.sin((t - cues.recordedAt - 0.37) * 4.8)})`,
        }} />
        <i className="reply-break" style={{ opacity: replyBreak }} />
        <div className="reply-label status-swap">
          <span style={{ opacity: recorded * (1 - waitingOut) }}>Reply pending</span>
          <span style={rise(lost, 10)}>Reply lost</span>
        </div>
      </div>
    </div>}

    {recoverIn > 0 && recoverOut < 1 && <div className="recovery cookbook-recovery" style={{
      opacity: recoverIn * (1 - recoverOut),
      transform: `translate(${(1 - pan) * 180}px, ${-recoverOut * 160}px)`,
    }}>
      <div className="label">After restart / Read-only</div>
      <div className="recovery-heading">Recover the original payment.</div>
      <div className="calls">
        <div className="call" style={rise(resolve, 22)}>
          <span className="call-index">01</span>
          <span>Resolve the saved request ID</span>
          <strong style={{ opacity: found }}>↳ payment ID found</strong>
        </div>
        <div className="call" style={rise(readStatus, 22)}>
          <span className="call-index">02</span>
          <span>Check that payment’s status</span>
          <strong style={{ opacity: status }}>↳ pending (example)</strong>
        </div>
      </div>
    </div>}

    {tokenOpacity > 0 && <div className="request-token" style={{
      opacity: tokenOpacity,
      transform: `translate(${tokenX}px, ${tokenY - recoverOut * 160}px)`,
    }}>Request ID · req_01</div>}

    {closeIn > 0 && <div className="payoff cookbook-payoff" style={{ opacity: closeIn }}>
      <div className="label">When the lookup misses</div>
      <div className="payoff-heading" style={rise(closeIn, 40)}>Lookup returns 404.</div>
      <div className="payoff-second" style={rise(closeLine, 46)}>Leave it unresolved.</div>
      <div className="cookbook-close-note" style={rise(closeDetail, 22)}>
        Reconcile the original attempt before sending a new payment.
      </div>
    </div>}
  </AbsoluteFill>;
}
