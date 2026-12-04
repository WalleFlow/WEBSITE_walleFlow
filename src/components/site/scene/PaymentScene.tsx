import { SceneBusinessWallet } from './SceneBusinessWallet';
import { SceneCapsule } from './SceneCapsule';
import { SceneCard } from './SceneCard';
import { SceneCheckout } from './SceneCheckout';
import { SceneCurrent } from './SceneCurrent';
import { ScenePocketWallet } from './ScenePocketWallet';
import { SceneSteps } from './SceneSteps';

interface PaymentSceneProps {
  /** "Sample checkout". */
  note: string;
  concept: string;
  amount: string;
  payLabel: string;
}

/**
 * "From the pocket to your wallet" (docs/02-diseno.md, "Escena del hero"): the customer's card
 * leaves their wallet, pays in a glass checkout, a teal drop runs through the USD → USDC capsule
 * and settles in gold in the business wallet. A CSS-only loop (src/styles/hero-scene.css), so it
 * plays before hydration and needs no client JavaScript. The un-animated styles are the final
 * composition, which is what reduced motion shows. Decorative: the hero copy says the same.
 */
export function PaymentScene({ note, concept, amount, payLabel }: PaymentSceneProps) {
  return (
    <div aria-hidden="true" data-scene="" className="ps">
      <div className="ps-stage">
        <SceneCheckout note={note} concept={concept} amount={amount} payLabel={payLabel} />
        <SceneCurrent layer="line" />
        <SceneCapsule />
        <SceneBusinessWallet />
        <ScenePocketWallet layer="back" />
        <SceneCard />
        <ScenePocketWallet layer="front" />
        <SceneCurrent layer="drop" />
      </div>
      <SceneSteps />
    </div>
  );
}
