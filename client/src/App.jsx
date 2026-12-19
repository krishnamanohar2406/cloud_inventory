import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ResourceDetail from './pages/ResourceDetail.jsx';
import ResourceForm from './pages/ResourceForm.jsx';
import ResourceList from './pages/ResourceList.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));

function App() {
  return (
    <Suspense fallback={<main className="main-content dashboard-loading" role="status">Loading page…</main>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="resources" element={<ResourceList />} />
          <Route path="resources/new" element={<ResourceForm />} />
          <Route path="resources/:id" element={<ResourceDetail />} />
          <Route path="resources/:id/edit" element={<ResourceForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
