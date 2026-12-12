import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import { Loading, EmptyState } from './components/States';
import { Link } from 'react-router-dom';
import { RequireAuth, RequireAdmin, PublicOnly } from './auth/guards';
import PublicLayout from './pages/Public/PublicLayout';

const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const Farms = lazy(() => import('./pages/Farms/Farms'));
const FarmDetail = lazy(() => import('./pages/Farms/FarmDetail'));
const Sheds = lazy(() => import('./pages/Sheds/Sheds'));
const ShedDetail = lazy(() => import('./pages/Sheds/ShedDetail'));
const Flocks = lazy(() => import('./pages/Flocks/Flocks'));
const FlockDetail = lazy(() => import('./pages/Flocks/FlockDetail'));
const Breeds = lazy(() => import('./pages/Breeds/Breeds'));
const FeedManagement = lazy(() => import('./pages/Feed/FeedManagement'));
const FeedIssues = lazy(() => import('./pages/Feed/FeedIssues'));
const Mortality = lazy(() => import('./pages/Mortality/Mortality'));
const Vaccinations = lazy(() => import('./pages/Vaccinations/Vaccinations'));
const EggProduction = lazy(() => import('./pages/Eggs/EggProduction'));
const EggStock = lazy(() => import('./pages/Eggs/EggStock'));
const BirdSales = lazy(() => import('./pages/BirdSales/BirdSales'));
const PurchaseOrders = lazy(() => import('./pages/PurchaseOrders/PurchaseOrders'));
const Suppliers = lazy(() => import('./pages/Suppliers/Suppliers'));
const Reports = lazy(() => import('./pages/Reports/Reports'));
const Settings = lazy(() => import('./pages/Settings/Settings'));
const Home = lazy(() => import('./pages/Public/Home'));
const About = lazy(() => import('./pages/Public/About'));
const Login = lazy(() => import('./pages/Auth/Login'));
const Signup = lazy(() => import('./pages/Auth/Signup'));
const AdminUsers = lazy(() => import('./pages/Admin/AdminUsers'));

export default function App() {
  return (
    <Suspense fallback={<Loading label="Loading page…" />}>
      <Routes>
        {/* public website */}
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
        </Route>
        <Route path="login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="signup" element={<PublicOnly><Signup /></PublicOnly>} />
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="farms" element={<Farms />} />
          <Route path="farms/:id" element={<FarmDetail />} />
          <Route path="sheds" element={<Sheds />} />
          <Route path="sheds/:id" element={<ShedDetail />} />
          <Route path="flocks" element={<Flocks />} />
          <Route path="flocks/:id" element={<FlockDetail />} />
          <Route path="breeds" element={<Breeds />} />
          <Route path="feed" element={<FeedManagement />} />
          <Route path="feed-issues" element={<FeedIssues />} />
          <Route path="mortality" element={<Mortality />} />
          <Route path="vaccinations" element={<Vaccinations />} />
          <Route path="eggs" element={<EggProduction />} />
          <Route path="egg-stock" element={<EggStock />} />
          <Route path="bird-sales" element={<BirdSales />} />
          <Route path="purchase-orders" element={<PurchaseOrders />} />
          <Route path="suppliers" element={<Suppliers />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="admin" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
          <Route
            path="*"
            element={<EmptyState title="Page not found" text="That address does not match any page." action={<Link className="btn" to="/dashboard">Back to dashboard</Link>} />}
          />
        </Route>
      </Routes>
    </Suspense>
  );
}
