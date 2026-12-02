import { createRoot } from 'react-dom/client';
import DesignLab from './DesignLab';

createRoot(document.getElementById('root')!).render(import.meta.env.VITE_MOMENTUM_TEST ? <DesignLab /> : <p>This design preview is available in Momentum Test only.</p>);
