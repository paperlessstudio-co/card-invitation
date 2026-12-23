import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import { AllCollections, CollectionPage, SubCategoryPage } from './pages/Collections';
import DesignPage from './pages/Design';
import { DivisionPage, ProductPage, ShopPage } from './pages/Shop';
import { BundlePage, PackagesPage } from './pages/Packages';
import { About, Contact, CustomDesign, HowToOrder, Terms } from './pages/Info';
import NotFound from './pages/NotFound';
import OrderPage from './order/OrderPage';
import SuccessPage from './order/SuccessPage';
import TrackPage from './order/TrackPage';
import AdminRoute from './admin/AdminRoute';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="collections" element={<AllCollections />} />
        <Route path="collections/:slug" element={<CollectionPage />} />
        <Route path="collections/:slug/:sub" element={<SubCategoryPage />} />
        <Route path="designs/:param" element={<DesignPage />} />
        <Route path="products" element={<ShopPage />} />
        <Route path="products/:division" element={<DivisionPage />} />
        <Route path="products/:division/:product" element={<ProductPage />} />
        <Route path="packages" element={<PackagesPage />} />
        <Route path="packages/:slug" element={<BundlePage />} />
        <Route path="about" element={<About />} />
        <Route path="how-to-order" element={<HowToOrder />} />
        <Route path="custom-design" element={<CustomDesign />} />
        <Route path="contact" element={<Contact />} />
        <Route path="terms" element={<Terms />} />
        <Route path="order" element={<OrderPage />} />
        <Route path="order/success" element={<SuccessPage />} />
        <Route path="order/track" element={<TrackPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="admin" element={<AdminRoute />} />
    </Routes>
  );
}
