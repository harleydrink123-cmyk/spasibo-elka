import { Snowfall } from './Snowfall';
import { StarField } from './StarField';

export function AppBackground() {
  return (
    <>
      <div className="app-bg" aria-hidden="true">
        <div className="app-bg__aurora app-bg__aurora--one" />
        <div className="app-bg__aurora app-bg__aurora--two" />
        <div className="app-bg__aurora app-bg__aurora--three" />
        <StarField />
        <div className="app-bg__grain" />
      </div>
      <Snowfall />
    </>
  );
}
