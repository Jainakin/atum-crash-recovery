import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import run from "./demo-run.json";
import { Voiceover, type NarrationProps } from "./Voiceover";
import "./style.css";

const ease = Easing.bezier(0.36, 0, 0.18, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const progress = (time: number, start: number, end: number) =>
  interpolate(time, [start, end], [0, 1], { ...clamp, easing: ease });
const between = (from: number, to: number, t: number) => from + (to - from) * t;
const rise = (t: number, distance = 35): CSSProperties => ({
  opacity: t,
  transform: `translateY(${(1 - t) * distance}px)`,
});

function Label({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div className="label" style={style}>{children}</div>;
}

const planned = {
  introCrashAt: 2.65, hookExitAt: 4.83, terminalAt: 4.7, savedAt: 6.55,
  handoffAt: 8.75, gatewayAt: 9.5, recordedAt: 10.05, waitAt: 10.65,
  replyBreakAt: 12.05, restartAt: 14, resolveAt: 16.2, foundAt: 17.28,
  statusAt: 18.62, completedAt: 19.45, payoffAt: 20.65, secondSubmitAt: 21.75, metricsAt: 22.45,
};

// Timeline seconds measured from the supplied take, including its 0.10 s lead-in.
const measured: typeof planned = {
  introCrashAt: 2.8, hookExitAt: 5.3, terminalAt: 5.15, savedAt: 7.49,
  handoffAt: 9.28, gatewayAt: 10.24, recordedAt: 11.02, waitAt: 11.5,
  replyBreakAt: 12.6, restartAt: 14.58, resolveAt: 16.26, foundAt: 17.33,
  statusAt: 17.98, completedAt: 18.75, payoffAt: 19.47, secondSubmitAt: 20.68, metricsAt: 21.35,
};

function Rails({ time, duration, timing }: { time: number; duration: number; timing: typeof planned }) {
  const beats = [
    { label: "Submit", start: 0 },
    { label: "Reply lost", start: timing.gatewayAt },
    { label: "Recover", start: timing.restartAt },
    { label: "Verified", start: timing.payoffAt },
  ];
  return (
    <>
      <header className="rail top">
        <div className="identity"><i /> ATUM <span /> PAYMENT RECOVERY</div>
        <div>LOOPBACK FIXTURE <b> / </b> SYNTHETIC FUNDS</div>
      </header>
      <footer className="rail bottom">
        {beats.map(({ label, start }, index) => {
          const next = beats[index + 1]?.start ?? duration;
          return (
            <div className={time >= start && time < next ? "beat active" : "beat"} key={label}>
              <div className="beat-track"><i style={{ width: `${interpolate(time, [start, next], [0, 100], clamp)}%` }} /></div>
              {label}
            </div>
          );
        })}
      </footer>
    </>
  );
}

const [beforeToken, afterToken] = run.persisted.split(run.requestId);

export function AtumRecovery({ narrated, audioFile }: NarrationProps) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const time = frame / fps;
  const timing = narrated ? measured : planned;
  const {
    introCrashAt, hookExitAt, terminalAt, savedAt, handoffAt, gatewayAt, recordedAt, waitAt,
    replyBreakAt, restartAt, resolveAt, foundAt, statusAt, completedAt, payoffAt, secondSubmitAt, metricsAt,
  } = timing;
  const hookIn = progress(time, 0, 0.5);
  const hookOut = progress(time, hookExitAt, hookExitAt + 0.69);
  const terminalIn = progress(time, terminalAt, terminalAt + 0.82);
  const terminalOut = progress(time, handoffAt + 0.12, handoffAt + 0.78);
  const handoff = progress(time, handoffAt, handoffAt + 0.94);
  const pan = progress(time, restartAt - 0.1, restartAt + 0.89);
  const end = progress(time, payoffAt - 0.16, payoffAt + 0.45);
  const terminalY = between(690, 311, terminalIn);
  const terminalText = progress(time, savedAt, savedAt + 0.53);
  const fixtureIn = progress(time, gatewayAt - 0.42, gatewayAt + 0.17);
  const accepted = progress(time, recordedAt, recordedAt + 0.4);
  const waitingPulse = 1 + 0.24 * Math.sin((time - waitAt) * Math.PI * 2 / 1.3);
  const offline = progress(time, replyBreakAt, replyBreakAt + 0.32);
  const waitingOut = progress(time, replyBreakAt, replyBreakAt + 0.13);
  const lostIn = progress(time, replyBreakAt + 0.13, replyBreakAt + 0.34);
  const gatewayOut = progress(time, restartAt - 0.1, restartAt + 0.42);
  const recoveryIn = progress(time, restartAt + 0.38, restartAt + 0.92);
  const recoveryOut = progress(time, payoffAt - (narrated ? 0.21 : 0.38), payoffAt + 0.06);
  const resolveIn = progress(time, resolveAt, resolveAt + 0.38);
  const statusIn = progress(time, statusAt, statusAt + 0.38);
  const payoffSpring = { damping: 27, stiffness: 180, mass: 0.85 };
  const endHeadline = spring({ frame: frame - Math.round(payoffAt * fps), fps, config: payoffSpring });
  const endSecond = spring({ frame: frame - Math.round(secondSubmitAt * fps), fps, config: payoffSpring });
  const tokenX = between(between(174, 870, handoff), 146, pan);
  const tokenY = between(between(terminalY + 251, 505, handoff), 390, pan);
  const tokenVisible = terminalText * (1 - recoveryOut);

  return (
    <AbsoluteFill className="film">
      {narrated && audioFile && <Voiceover file={audioFile} />}
      <div className="stage-lines" />
      <Rails time={time} duration={durationInFrames / fps} timing={timing} />

      {hookOut < 1 && <div className="hook" style={{
        opacity: hookIn * (1 - hookOut),
        transform: `translateY(${(1 - hookIn) * 46 - hookOut * 100}px)`,
      }}>
        <div className="hook-first">Recover a stablecoin payment.</div>
        <div className="hook-second" style={rise(progress(time, introCrashAt, introCrashAt + 0.59), 26)}>The app crashed before the reply.</div>
      </div>}

      {terminalIn > 0 && terminalOut < 1 && <div className="terminal" style={{
        transform: `translate(${130 - terminalOut * 390}px, ${terminalY}px)`,
        opacity: terminalIn * (1 - terminalOut),
      }}>
        <div className="terminal-bar"><i /> Terminal <span>CAPTURED STDOUT · EXCERPT</span></div>
        <div className="terminal-command"><b>$</b> npm run demo</div>
        <div className="terminal-excerpt" style={{ opacity: terminalText }}>
          <div>{beforeToken}</div>
          <div className="terminal-tail">{afterToken.trimStart()}</div>
        </div>
      </div>}

      {fixtureIn > 0 && gatewayOut < 1 && <div className="gateway-shot" style={{
        opacity: fixtureIn * (1 - gatewayOut),
        transform: `translate(${(1 - fixtureIn) * 190 - pan * 720}px, ${-pan * 115}px) scale(${1 + pan * 0.08})`,
      }}>
        <div className="payer">
          <div className="payer-mark" style={{
            opacity: 1 - offline * 0.65,
            transform: `translateY(${offline * 5}px) scale(${1 - offline * 0.06})`,
          }}>›_</div>
          <Label>Payer process</Label>
          <div className="payer-state status-swap">
            <span style={{ opacity: 1 - waitingOut, transform: `translateY(${-waitingOut * 12}px)` }}>Awaiting reply</span>
            <span style={rise(lostIn, 12)}>Process killed</span>
          </div>
        </div>
        <div className="gateway">
          <Label>Local gateway fixture</Label>
          <div className="gateway-mark"><i /><i /><i /></div>
          <div className="gateway-state" style={rise(accepted, 16)}>Payment recorded</div>
        </div>
        <div className="reply-track">
          <div className="reply-line left" style={{ transform: `scaleX(${1 - offline * 0.08})` }} />
          <div className="reply-line right" style={{ transform: `scaleX(${1 - offline * 0.066})` }} />
          <i className="reply-pulse" style={{
            opacity: progress(time, waitAt, waitAt + 0.27) * (1 - offline),
            transform: `scale(${waitingPulse * (1 - offline * 0.28)})`,
          }} />
          <i className="reply-break" style={{ opacity: offline, transform: `scale(${0.65 + offline * 0.35})` }} />
          <div className="reply-label status-swap">
            <span style={{
              opacity: progress(time, waitAt + 0.07, waitAt + 0.39) * (1 - waitingOut),
              transform: `translateY(${-waitingOut * 10}px)`,
            }}>Reply withheld</span>
            <span style={rise(lostIn, 10)}>Reply lost</span>
          </div>
        </div>
      </div>}

      {recoveryIn > 0 && recoveryOut < 1 && <div className="recovery" style={{
        opacity: recoveryIn * (1 - recoveryOut),
        transform: `translate(${(1 - pan) * 190}px, ${-recoveryOut * 175}px)`,
      }}>
        <Label>Restarted payer / Atum SDK {run.sdkVersion} / Read-only</Label>
        <div className="recovery-heading">Recover by request ID.</div>
        <div className="calls">
          <div className="call" style={rise(resolveIn, 22)}>
            <span className="call-index">01</span>
            <span>resolvePayment(&#123; requestId &#125;)</span>
            <strong style={{ opacity: progress(time, foundAt, foundAt + 0.34) }}>↳ payment ID found</strong>
          </div>
          <div className="call" style={rise(statusIn, 22)}>
            <span className="call-index">02</span>
            <span>getPaymentStatus(&#123; paymentId &#125;)</span>
            <strong style={{ opacity: progress(time, completedAt, completedAt + 0.37) }}>↳ completed</strong>
          </div>
        </div>
      </div>}

      {tokenVisible > 0 && <div className="request-token" style={{
        transform: `translate(${tokenX}px, ${tokenY - recoveryOut * 175}px)`, opacity: tokenVisible,
      }}>
        {run.requestId}
      </div>}

      {end > 0 && <div className="payoff" style={{ opacity: end }}>
        <Label>Verified fixture result</Label>
        <div className="payoff-heading" style={rise(endHeadline, 70)}>One payment.</div>
        <div className="payoff-second" style={rise(endSecond, 70)}>No second submit.</div>
        <div className="metrics">
          {[["1", "Submit"], ["1", "Payment record"], ["0", "Gateway writes during recovery"]].map(([value, label], index) =>
            <div className="metric" style={rise(progress(time, metricsAt + index * 0.15, metricsAt + 0.47 + index * 0.15), 25)} key={label}>
              <b>{value}</b><span>{label}</span>
            </div>
          )}
        </div>
      </div>}

    </AbsoluteFill>
  );
}
