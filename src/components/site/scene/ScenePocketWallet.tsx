interface ScenePocketWalletProps {
  /** The card slides out between the two flaps, so each flap is its own layer of the stage. */
  layer: 'back' | 'front';
}

/** The customer's pocket wallet: two flat forest-abyss flaps with dotted sage stitching. */
export function ScenePocketWallet({ layer }: ScenePocketWalletProps) {
  if (layer === 'back') return <div className="ps-pocket ps-pocket-back" />;
  return (
    <div className="ps-pocket ps-pocket-front">
      <span className="ps-flap" />
    </div>
  );
}
