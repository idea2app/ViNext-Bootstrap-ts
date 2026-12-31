import HomePage from './HomePage';
import { pageMetadata } from '@/lib/metadata';

export const generateMetadata = ({ params }: { params: Promise<{ lang: string }> }) =>
  pageMetadata(params, 'home_page');

export default HomePage;
