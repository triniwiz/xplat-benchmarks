import '../src/styles.css';
import { Slot } from 'one';
import { App } from '../src/App';

export default function RootLayout() {
  return (
    <>
      <App />
      <Slot />
    </>
  );
}
