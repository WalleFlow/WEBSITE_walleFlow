import { SceneDots } from './SceneDots';

/**
 * The customer's payment card: cream to mist, a teal chip and four groups of ink dots. No network
 * mark, no number, no name.
 */
export function SceneCard() {
  return (
    <div className="ps-card">
      <span className="ps-card-chip" />
      <span className="ps-card-dots">
        <SceneDots groups={[4, 4, 4, 4]} />
      </span>
    </div>
  );
}
