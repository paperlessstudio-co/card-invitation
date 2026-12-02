import { Link } from 'react-router-dom';
import { useSeo } from '../lib/seo';

export default function NotFound() {
  useSeo({ title: 'Page not found', description: 'This page could not be found.' });
  return (
    <section className="container-x py-32 text-center">
      <p className="font-script text-[4rem] text-mocha leading-none">Oops</p>
      <h1 className="mt-4 text-h1">This page has wandered off.</h1>
      <p className="mt-5 text-ink-soft">The link may be old, or the design may have moved.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-4"><Link to="/collections" className="btn btn-solid">Browse collections</Link><Link to="/" className="btn btn-outline">Go home</Link></div>
    </section>
  );
}
