import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Space, Input, Typography, Spin } from 'antd';
import { DownloadOutlined, ArrowLeftOutlined, SearchOutlined } from '@ant-design/icons';
import { prismService } from '../services/api';
import { formatBytes } from '../utils/formatBytes';
import type { VM } from '../types';
import VMDetailModal from '../components/modals/VMDetailModal';
import VMExportModal from '../components/modals/VMExportModal';


const { Title } = Typography;

const VMListPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [vms, setVms] = useState<VM[]>([]);
    const [searchText, setSearchText] = useState('');
    const [selectedVmUuid, setSelectedVmUuid] = useState<string | null>(null);
    const [detailModalVisible, setDetailModalVisible] = useState(false);
    const [exportModalVisible, setExportModalVisible] = useState(false);

    useEffect(() => {
        if (id) {
            fetchVMs();
        }
    }, [id]);

    const fetchVMs = async () => {
        setLoading(true);
        try {
            const response = await prismService.getVMs(id!);
            setVms(response.data);
        } catch (error) {
            console.error('Failed to fetch VMs', error);
        } finally {
            setLoading(false);
        }
    };



    const filteredVms = vms.filter(vm =>
        vm.name.toLowerCase().includes(searchText.toLowerCase())
    );

    const columns = [
        { title: 'Name', dataIndex: 'name', key: 'name', sorter: (a: VM, b: VM) => a.name.localeCompare(b.name) },
        {
            title: 'Power State', dataIndex: 'power_state', key: 'power_state',
            render: (state: string) => (
                <span style={{ color: state === 'on' ? '#52c41a' : '#ff4d4f' }}>
                    {state.toUpperCase()}
                </span>
            )
        },
        { title: 'vCPUs', dataIndex: 'num_vcpus', key: 'num_vcpus', sorter: (a: VM, b: VM) => a.num_vcpus - b.num_vcpus },
        {
            title: 'Memory', dataIndex: 'memory_mb', key: 'memory_mb',
            render: (mb: number) => formatBytes(mb * 1024 * 1024),
            sorter: (a: VM, b: VM) => a.memory_mb - b.memory_mb
        },
        {
            title: 'Actions',
            key: 'actions',
            render: (_: any, record: VM) => (
                <Button type="link" onClick={() => { setSelectedVmUuid(record.uuid); setDetailModalVisible(true); }}>
                    Details
                </Button>
            ),
        },
    ];

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <Space>
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${id}`)}>Back</Button>
                    <Title level={3} style={{ margin: 0 }}>Virtual Machines</Title>
                </Space>
                <Space>
                    <Input
                        placeholder="Search VMs..."
                        prefix={<SearchOutlined />}
                        value={searchText}
                        onChange={e => setSearchText(e.target.value)}
                        style={{ width: 200 }}
                    />
                    <Button icon={<DownloadOutlined />} onClick={() => setExportModalVisible(true)}>Export...</Button>
                </Space>
            </div>

            <Spin spinning={loading}>
                <Table
                    dataSource={filteredVms}
                    columns={columns}
                    rowKey="uuid"
                    pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (total) => `Total ${total} VMs` }}
                />
            </Spin>

            <VMDetailModal
                visible={detailModalVisible}
                onCancel={() => setDetailModalVisible(false)}
                prismElementId={id!}
                vmUuid={selectedVmUuid}
            />

            <VMExportModal
                visible={exportModalVisible}
                onCancel={() => setExportModalVisible(false)}
                prismElementId={id!}
            />
        </div>
    );
};

export default VMListPage;
