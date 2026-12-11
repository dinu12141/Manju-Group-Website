import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { CartProvider } from "./contexts/CartContext";
import { WishlistProvider } from "./contexts/WishlistContext";
import Home from "./pages/Home";
import ScrollToTop from "./components/ScrollToTop";
import Snowfall from "./components/Snowfall";
import SantaSleighRide from "./components/SantaSleighRide";

// Dynamic code-split pages for blazing fast initial load
const Products = lazy(() => import("./pages/Products"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Brands = lazy(() => import("./pages/Brands"));
const BrandPage = lazy(() => import("./pages/BrandPage"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Locations = lazy(() => import("./pages/Locations"));
const FAQ = lazy(() => import("./pages/FAQ"));
const News = lazy(() => import("./pages/News"));
const NewsDetail = lazy(() => import("./pages/NewsDetail"));
import Account from "./pages/Account";
const OrderDetail = lazy(() => import("./pages/OrderDetail"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminTracking = lazy(() => import("./pages/AdminTracking"));
const TrackCheckin = lazy(() => import("./pages/TrackCheckin"));
const SparePartsCatalog = lazy(() => import("./pages/SparePartsCatalog"));
const NotFound = lazy(() => import("./pages/NotFound"));

function PageLoading() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-3 border-[#0052B4] border-t-transparent animate-spin" />
    </div>
  );
}

function Router() {
  const [location] = useLocation();
  const hideSnowfall =
    location.startsWith("/admin") || location.startsWith("/track");

  return (
    <>
      <ScrollToTop />
      {!hideSnowfall && (
        <>
          <Snowfall />
          <SantaSleighRide />
        </>
      )}
      <Suspense fallback={<PageLoading />}>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/products" component={Products} />
          <Route path="/products/:slug">
            {params => <ProductDetail params={params as { slug: string }} />}
          </Route>
          <Route path="/product/:slug">
            {params => <ProductDetail params={params as { slug: string }} />}
          </Route>
          <Route path="/brands" component={Brands} />
          <Route path="/brands/:slug">
            {params => <BrandPage params={params as { slug: string }} />}
          </Route>
          <Route path="/cart" component={Cart} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/about" component={About} />
          <Route path="/contact" component={Contact} />
          <Route path="/locations" component={Locations} />
          <Route path="/faq" component={FAQ} />
          <Route path="/news" component={News} />
          <Route path="/news/:slug">
            {params => <NewsDetail params={params as { slug: string }} />}
          </Route>
          <Route path="/account" component={Account} />
          <Route path="/wishlist" component={Account} />
          <Route path="/login" component={Account} />
          <Route path="/signin" component={Account} />
          <Route path="/register" component={Account} />
          <Route path="/signup" component={Account} />
          <Route path="/my-orders" component={Account} />
          <Route path="/account/orders/:id">
            {params => <OrderDetail params={params as { id: string }} />}
          </Route>
          <Route path="/admin" component={Admin} />
          <Route path="/admin/tracking" component={AdminTracking} />
          <Route path="/track/:token">
            {params => <TrackCheckin params={params as { token: string }} />}
          </Route>
          <Route path="/spare-parts-catalog" component={SparePartsCatalog} />
          <Route path="/catalogs/spare-parts" component={SparePartsCatalog} />
          <Route path="/price-list" component={SparePartsCatalog} />
          <Route path="/404" component={NotFound} />
          <Route component={NotFound} />
        </Switch>
      </Suspense>
    </>
  );
}

function App() {
  // Automatically remove trailing hash (#) or OAuth fragments from browser address bar
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      // Delay slightly so Supabase auth listener can extract the tokens if needed
      const timer = setTimeout(() => {
        if (
          window.location.hash.includes("access_token") ||
          window.location.hash.includes("error") ||
          window.location.hash === "#" ||
          window.location.hash.length <= 1
        ) {
          window.history.replaceState(
            null,
            "",
            window.location.pathname + window.location.search
          );
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <CartProvider>
          <WishlistProvider>
            <TooltipProvider>
              <Toaster />
              <Router />
            </TooltipProvider>
          </WishlistProvider>
        </CartProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
