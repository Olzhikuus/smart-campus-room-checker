// Entry view switch: Practice #12 by default; the Practice #11 app stays reachable at #v11.
import { useEffect, useState } from 'react';
import App from '@/App';
import Practice12App from './Practice12App';
import { viewForHash } from './route';

export default function Root() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  return viewForHash(hash) === 'v11' ? <App /> : <Practice12App />;
}
