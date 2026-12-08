import { Html5Audio, Sequence, staticFile, useVideoConfig } from "remotion";

export type NarrationProps = {
  narrated: boolean;
  audioFile?: string;
};

export function Voiceover({ file }: { file: string }) {
  const { fps } = useVideoConfig();
  const leadInSeconds = 0.1;

  return (
    <Sequence from={Math.round(leadInSeconds * fps)} layout="none">
      <Html5Audio src={staticFile(file)} volume={0.94} />
    </Sequence>
  );
}
