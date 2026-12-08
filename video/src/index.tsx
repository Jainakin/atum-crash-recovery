import { Composition, registerRoot } from "remotion";
import { AtumRecovery } from "./AtumRecovery";
import { Cookbook, cookbookSeconds } from "./Cookbook";

const cookbookNarratedSeconds = 23.5;

function Root() {
  return (
    <>
      <Composition
        id="AtumRecovery"
        component={AtumRecovery}
        defaultProps={{ narrated: false }}
        durationInFrames={1500}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="AtumRecoveryNarrated"
        component={AtumRecovery}
        defaultProps={{ narrated: true }}
        durationInFrames={1410}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="AtumCookbook"
        component={Cookbook}
        defaultProps={{ narrated: false }}
        durationInFrames={cookbookSeconds * 60}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="AtumCookbookNarrated"
        component={Cookbook}
        defaultProps={{ narrated: true }}
        durationInFrames={Math.round(cookbookNarratedSeconds * 60)}
        fps={60}
        width={1920}
        height={1080}
      />
    </>
  );
}

registerRoot(Root);
