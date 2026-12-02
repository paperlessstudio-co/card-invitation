import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import { AllCollections, CollectionPage } from './pages/Collections';
import DesignPage from './pages/Design';
import { About, Contact, CustomDesign, HowToOrder, Terms } from './pages/Info';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="collections" element={<AllCollections />} />
        <Route path="collections/:slug" element={<CollectionPage />} />
        <Route path="designs/:param" element={<DesignPage />} />
        <Route path="about" element={<About />} />
        <Route path="how-to-order" element={<HowToOrder />} />
        <Route path="custom-design" element={<CustomDesign />} />
        <Route path="contact" element={<Contact />} />
        <Route path="terms" element={<Terms />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
