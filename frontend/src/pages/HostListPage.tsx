import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Space, Typography, Spin, Tag } from 'antd';
import { DownloadOutlined, ArrowLeftOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { prismService } from '../services/api';
import { formatBytes } from '../utils/formatBytes';
import type { Host } from '../types';
import HostDetailModal from '../components/modals/HostDetailModal';
import { saveAs } from 'file-saver';

const { Title, Text } = Typography;

const HostListPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [hosts, setHosts] = useState<Host[]>([]);
    const [selectedHostUuid, setSelectedHostUuid] = useState<string | null>(null);
    const [detailModalVisible, setDetailModalVisible] = useState(false);

    useEffect(() => {
        if (id) {
            fetchHosts();
        }
    }, [id]);

    const fetchHosts = async () => {
        setLoading(true);
        try {
            const response = await prismService.getHosts(id!);
            // Sort hosts by block_serial for grouping
            const sorted = [...response.data].sort((a, b) => {
                const blockA = a.block_serial || '';
                const blockB = b.block_serial || '';
                return blockA.localeCompare(blockB);
            });
            setHosts(sorted);
        } catch (error) {
            console.error('Failed to fetch hosts', error);
        } finally {
            setLoading(false);
        }
    };

    const handleExportJson = () => {
        const exportData = hosts.map(h => ({
            ...h,
            memory_capacity_gb: parseFloat((h.memory_capacity_in_bytes / (1024 ** 3)).toFixed(2)),
            memory_capacity_in_bytes: undefined,
        }));
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        saveAs(blob, `hosts-${id}.json`);
    };

    // Build block grouping info for rowSpan
    const blockGroups = React.useMemo(() => {
        const groups: Record<string, { count: number; firstIndex: number }> = {};
        hosts.forEach((host, index) => {
            const blockKey = host.block_serial || `__no_block_${host.uuid}`;
            if (!groups[blockKey]) {
                groups[blockKey] = { count: 0, firstIndex: index };
            }
            groups[blockKey].count++;
        });
        return groups;
    }, [hosts]);

    const columns = [
        {
            title: 'Block',
            key: 'block',
            width: 180,
            render: (_: any, record: Host, index: number) => {
                const blockKey = record.block_serial || `__no_block_${record.uuid}`;
                const group = blockGroups[blockKey];

                // Only show for the first host in each block
                if (group && index === group.firstIndex) {
                    return {
                        children: (
                            <div>
                                <Tag color="geekblue" style={{ marginBottom: 4 }}>
                                    {record.block_model || 'Unknown Model'}
                                </Tag>
                                <br />
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                    S/N: {record.block_serial || '-'}
                                </Text>
                            </div>
                        ),
                        props: { rowSpan: group.count },
                    };
                }
                return { children: null, props: { rowSpan: 0 } };
            },
        },
        { title: 'Name', dataIndex: 'name', key: 'name' },
        {
            title: 'Host IP',
            dataIndex: 'host_ip',
            key: 'host_ip',
            render: (ip: string) => ip || '-',
        },
        { title: 'CPU Cores', dataIndex: 'num_cpu_cores', key: 'num_cpu_cores', width: 90 },
        { title: 'Memory', dataIndex: 'memory_capacity_in_bytes', key: 'memory', render: (bytes: number) => formatBytes(bytes), width: 110 },
        { title: 'VMs', dataIndex: 'num_vms', key: 'num_vms', render: (val: number) => val ?? '-', width: 60 },
        {
            title: 'Actions',
            key: 'actions',
            width: 90,
            align: 'center' as const,
            render: (_: any, record: Host) => (
                <Button type="link" size="small" icon={<InfoCircleOutlined />} onClick={() => { setSelectedHostUuid(record.uuid); setDetailModalVisible(true); }}>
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
                    <Title level={3} style={{ margin: 0 }}>Hosts</Title>
                </Space>
                <Space>
                    <Button icon={<DownloadOutlined />} onClick={handleExportJson}>Export JSON</Button>
                </Space>
            </div>

            <Spin spinning={loading}>
                <Table
                    dataSource={hosts}
                    columns={columns}
                    rowKey="uuid"
                    pagination={false}
                    bordered
                />
            </Spin>

            <HostDetailModal
                visible={detailModalVisible}
                onCancel={() => setDetailModalVisible(false)}
                prismElementId={id!}
                hostUuid={selectedHostUuid}
            />
        </div>
    );
};

export default HostListPage;
