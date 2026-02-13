import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import VMListPage from './pages/VMListPage';
import HostListPage from './pages/HostListPage';
import StoragePage from './pages/StoragePage';
import AlertListPage from './pages/AlertListPage';
import { ConfigProvider } from 'antd';

const App: React.FC = () => {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 8,
          colorBgContainer: '#ffffff',
        },
      }}
    >
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<div style={{ textAlign: 'center', marginTop: 50 }}>Select a Prism Element from the sidebar</div>} />
            <Route path="dashboard/:id" element={<Dashboard />} />
            <Route path="dashboard/:id/vms" element={<VMListPage />} />
            <Route path="dashboard/:id/hosts" element={<HostListPage />} />
            <Route path="dashboard/:id/storage" element={<StoragePage />} />
            <Route path="dashboard/:id/alerts" element={<AlertListPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </ConfigProvider>
  );
};

export default App;

