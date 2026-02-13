import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Col, Row, Statistic, Typography, Spin } from 'antd';
import { DesktopOutlined, HddOutlined, AlertOutlined, DatabaseOutlined, DashboardOutlined } from '@ant-design/icons';
import { prismService } from '../services/api';
import { formatBytes } from '../utils/formatBytes';
import type { ClusterInfo, VMStats, ControllerStats, Host, StorageStats, AlertSummary } from '../types';

const { Title } = Typography;

const Dashboard: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Data states
  const [cluster, setCluster] = useState<ClusterInfo | null>(null);
  const [vmStats, setVmStats] = useState<VMStats | null>(null);
  const [controllerStats, setControllerStats] = useState<ControllerStats | null>(null);
  const [hosts, setHosts] = useState<Host[]>([]);
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [alertSummary, setAlertSummary] = useState<AlertSummary | null>(null);

  useEffect(() => {
    if (id) {
      fetchAllData();
    }
  }, [id]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [clusterRes, vmRes, ctrlRes, hostsRes, storageRes, alertRes] = await Promise.all([
        prismService.getCluster(id!),
        prismService.getVMStats(id!),
        prismService.getClusterStats(id!),
        prismService.getHosts(id!),
        prismService.getStorageStats(id!),
        prismService.getAlertsSummary(id!),
      ]);

      setCluster(clusterRes.data);
      setVmStats(vmRes.data);
      setControllerStats(ctrlRes.data);
      setHosts(hostsRes.data);
      setStorageStats(storageRes.data);
      setAlertSummary(alertRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate host aggregates
  const totalCores = hosts.reduce((sum, h) => sum + (h.num_cpu_cores || 0), 0);
  const totalMemory = hosts.reduce((sum, h) => sum + (h.memory_capacity_in_bytes || 0), 0);

  if (!id) return <div>Select a Prism Element</div>;
  if (loading && !cluster) return <Spin size="large" style={{ display: 'block', margin: 'auto', marginTop: 50 }} />;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={2}>{cluster?.name || 'Cluster Dashboard'}</Title>
      </div>

      <Row gutter={[16, 16]}>
        {/* Cluster Info */}
        <Col span={6}>
          <Card title="Software Version" bordered={false} hoverable>
            <Statistic title="AOS Version" value={cluster?.version || '-'} />
            <Statistic title="AHV Version" value={hosts.length > 0 ? (hosts[0].hypervisor_full_name || '-') : '-'} style={{ marginTop: 16 }} valueStyle={{ fontSize: 14 }} />
            <div style={{ marginTop: 16 }}>Timezone: {cluster?.timezone || '-'}</div>
          </Card>
        </Col>

        {/* VM Stats */}
        <Col span={6}>
          <Card
            title="Virtual Machines"
            bordered={false}
            hoverable
            onClick={() => navigate(`/dashboard/${id}/vms`)}
            style={{ cursor: 'pointer' }}
          >
            <Row gutter={16}>
              <Col span={12}>
                <Statistic title="Total" value={vmStats?.total_vms} prefix={<DesktopOutlined />} />
              </Col>
              <Col span={12}>
                <Statistic title="On / Off" value={`${vmStats?.powered_on || 0} / ${vmStats?.powered_off || 0}`} valueStyle={{ fontSize: 16 }} />
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Controller Performance */}
        <Col span={6}>
          <Card title="Controller Performance" bordered={false} hoverable>
            <Statistic title="IOPS" value={controllerStats?.controller_num_iops?.toFixed(0) || '-'} prefix={<DashboardOutlined />} />
            <Row gutter={16} style={{ marginTop: 16 }}>
              <Col span={12}>
                <Statistic title="Bandwidth" value={controllerStats?.controller_io_bandwidth_kBps?.toFixed(0) || '-'} suffix="kBps" valueStyle={{ fontSize: 14 }} />
              </Col>
              <Col span={12}>
                <Statistic title="Latency" value={controllerStats?.controller_avg_io_latency_usecs?.toFixed(0) || '-'} suffix="µs" valueStyle={{ fontSize: 14 }} />
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Alert Summary */}
        <Col span={6}>
          <Card
            title="Alerts"
            bordered={false}
            hoverable
            onClick={() => navigate(`/dashboard/${id}/alerts`)}
            style={{ cursor: 'pointer' }}
          >
            <Row gutter={16}>
              <Col span={12}>
                <Statistic title="Total" value={alertSummary?.total} prefix={<AlertOutlined />} />
              </Col>
              <Col span={12}>
                <div style={{ color: '#ff4d4f' }}>Critical: {alertSummary?.critical || 0}</div>
                <div style={{ color: '#faad14' }}>Warning: {alertSummary?.warning || 0}</div>
                <div style={{ color: '#1890ff' }}>Info: {alertSummary?.info || 0}</div>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Host Summary - Aggregated Info */}
        <Col span={12}>
          <Card
            title="Hosts"
            bordered={false}
            hoverable
            onClick={() => navigate(`/dashboard/${id}/hosts`)}
            style={{ cursor: 'pointer' }}
          >
            <Row gutter={16}>
              <Col span={8}>
                <Statistic title="Total Nodes" value={hosts.length} prefix={<HddOutlined />} />
              </Col>
              <Col span={8}>
                <Statistic title="Total Cores" value={totalCores} />
              </Col>
              <Col span={8}>
                <Statistic title="Total Memory" value={formatBytes(totalMemory)} />
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Storage Stats */}
        <Col span={12}>
          <Card
            title="Storage"
            bordered={false}
            hoverable
            onClick={() => navigate(`/dashboard/${id}/storage`)}
            style={{ cursor: 'pointer' }}
          >
            <Row gutter={16} style={{ textAlign: 'center' }}>
              <Col span={12}>
                <Statistic title="Containers" value={storageStats?.container_count} prefix={<DatabaseOutlined />} />
              </Col>
              <Col span={12}>
                <Statistic title="Volume Groups" value={storageStats?.volume_group_count} prefix={<DatabaseOutlined />} />
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
