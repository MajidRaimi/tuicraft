import Image from "next/image";
import Link from "next/link";
import { REPO_URL } from "@/shared/site";

export function FinalCall() {
  return (
    <section className="final" aria-labelledby="final-title">
      <div className="wrap final-in">
        <Image className="final-mark when-light" src="/brand/mark-light.svg" alt="" width={72} height={72} />
        <Image className="final-mark when-dark" src="/brand/mark-dark.svg" alt="" width={72} height={72} />
        <h2 id="final-title">Put the plan where you can see it.</h2>
        <p>
          Install the CLI and the skill, run <code>bunx tuicraft doctor</code> in Rex or tmux, and ask your
          agent for a plan.
        </p>
        <div className="actions actions-center">
          <Link className="btn" href="#install">
            Install tuicraft
          </Link>
          <a className="btn btn-quiet" href={REPO_URL}>
            Star on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
