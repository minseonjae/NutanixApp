import React, { useEffect, useState } from 'react';
import { Layout as AntLayout, Menu, Button, Typography, Modal, message } from 'antd';
import { PlusOutlined, DatabaseOutlined, DashboardOutlined, DesktopOutlined, HddOutlined, InboxOutlined, AlertOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { prismService } from '../services/api';
import type { PrismElement } from '../types';
import RegisterModal from './RegisterModal';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = AntLayout;
const { Title } = Typography;

const Layout: React.FC = () => {
  const [prismElements, setPrismElements] = useState<PrismElement[]>([]);
  const [registerModalVisible, setRegisterModalVisible] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const fetchPrismElements = async () => {
    try {
      const response = await prismService.getPrismElements();
      setPrismElements(response.data);
    } catch (error) {
      console.error('Failed to fetch Prism Elements', error);
    }
  };

  useEffect(() => {
    fetchPrismElements();
  }, []);

  // Parse current path to determine selected PE and page
  const pathParts = location.pathname.split('/');
  const currentPeId = pathParts[2];
  const currentPage = pathParts[3] || 'dashboard';

  const getPageTitle = () => {
    switch (currentPage) {
      case 'vms': return 'Virtual Machines';
      case 'hosts': return 'Hosts';
      case 'storage': return 'Storage';
      case 'alerts': return 'Alerts';
      default: return 'Dashboard';
    }
  };

  const handleDeleteCluster = (pe: PrismElement) => {
    Modal.confirm({
      title: 'Delete Cluster',
      content: `"${pe.cluster_name || pe.address}" 클러스터를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`,
      okText: '삭제',
      okType: 'danger',
      cancelText: '취소',
      onOk: async () => {
        try {
          await prismService.deletePrismElement(pe.id);
          message.success('클러스터가 삭제되었습니다.');
          // If we're currently viewing the deleted cluster, navigate home
          if (currentPeId === pe.id) {
            navigate('/');
          }
          fetchPrismElements();
        } catch (error) {
          message.error('클러스터 삭제에 실패했습니다.');
          console.error('Failed to delete Prism Element', error);
        }
      },
    });
  };

  // Build menu items with submenus for each PE
  const menuItems: MenuProps['items'] = prismElements.map((pe) => ({
    key: pe.id,
    icon: <DatabaseOutlined />,
    label: pe.cluster_name || pe.address,
    children: [
      { key: `${pe.id}-dashboard`, icon: <DashboardOutlined />, label: 'Dashboard', onClick: () => navigate(`/dashboard/${pe.id}`) },
      { key: `${pe.id}-vms`, icon: <DesktopOutlined />, label: 'Virtual Machines', onClick: () => navigate(`/dashboard/${pe.id}/vms`) },
      { key: `${pe.id}-hosts`, icon: <HddOutlined />, label: 'Hosts', onClick: () => navigate(`/dashboard/${pe.id}/hosts`) },
      { key: `${pe.id}-storage`, icon: <InboxOutlined />, label: 'Storage', onClick: () => navigate(`/dashboard/${pe.id}/storage`) },
      { key: `${pe.id}-alerts`, icon: <AlertOutlined />, label: 'Alerts', onClick: () => navigate(`/dashboard/${pe.id}/alerts`) },
      { type: 'divider' as const },
      { key: `${pe.id}-delete`, icon: <DeleteOutlined />, label: 'Delete Cluster', danger: true, onClick: (e: any) => { e.domEvent.stopPropagation(); handleDeleteCluster(pe); } },
    ],
  }));

  // Determine selected keys
  const selectedKeys = currentPeId ? [`${currentPeId}-${currentPage === '' ? 'dashboard' : currentPage}`] : [];
  const openKeys = currentPeId ? [currentPeId] : [];

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider width={250} theme="light" style={{ borderRight: '1px solid #f0f0f0' }}>
        <div style={{ padding: '16px', textAlign: 'center', borderBottom: '1px solid #f0f0f0' }}>
          <Title level={4} style={{ color: '#1890ff', margin: 0 }}>Nutanix App</Title>
        </div>
        <Menu
          theme="light"
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={menuItems}
          style={{ borderRight: 0 }}
        />
        <div style={{ padding: '16px', position: 'absolute', bottom: 0, width: '100%', borderTop: '1px solid #f0f0f0' }}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            block
            onClick={() => setRegisterModalVisible(true)}
          >
            Register PE
          </Button>
        </div>
      </Sider>
      <AntLayout>
        <Header style={{ padding: 0, background: '#ffffff', display: 'flex', alignItems: 'center', paddingLeft: '24px', boxShadow: '0 2px 8px #f0f1f2', zIndex: 1 }}>
          <Title level={3} style={{ margin: 0 }}>{getPageTitle()}</Title>
        </Header>
        <Content style={{ margin: '24px 16px 0', overflow: 'initial' }}>
          <div
            style={{
              padding: 24,
              minHeight: 360,
              background: 'transparent',
            }}
          >
            <Outlet />
          </div>
        </Content>
      </AntLayout>
      <RegisterModal
        visible={registerModalVisible}
        onCancel={() => setRegisterModalVisible(false)}
        onSuccess={() => {
          setRegisterModalVisible(false);
          fetchPrismElements();
        }}
      />
    </AntLayout>
  );
};

export default Layout;

