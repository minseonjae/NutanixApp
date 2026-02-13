import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tabs, Typography, Spin, Modal, Descriptions, Tag, Progress } from 'antd';
import { DownloadOutlined, ArrowLeftOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { prismService } from '../services/api';
import { formatBytes } from '../utils/formatBytes';
import type { StorageContainer, VolumeGroup } from '../types';
import { saveAs } from 'file-saver';

const { Title } = Typography;

const StoragePage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [containers, setContainers] = useState<StorageContainer[]>([]);
    const [volumeGroups, setVolumeGroups] = useState<VolumeGroup[]>([]);

    // Detail modal state
    const [containerDetailVisible, setContainerDetailVisible] = useState(false);
    const [selectedContainer, setSelectedContainer] = useState<StorageContainer | null>(null);
    const [vgDetailVisible, setVgDetailVisible] = useState(false);
    const [selectedVG, setSelectedVG] = useState<VolumeGroup | null>(null);

    useEffect(() => {
        if (id) {
            fetchData();
        }
    }, [id]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [containerRes, vgRes] = await Promise.all([
                prismService.getStorageContainers(id!),
                prismService.getVolumeGroups(id!),
            ]);
            setContainers(containerRes.data);
            setVolumeGroups(vgRes.data);
        } catch (error) {
            console.error('Failed to fetch storage data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleExportContainersJson = () => {
        const blob = new Blob([JSON.stringify(containers, null, 2)], { type: 'application/json' });
        saveAs(blob, `storage-containers-${id}.json`);
    };

    const handleExportVGsJson = () => {
        const blob = new Blob([JSON.stringify(volumeGroups, null, 2)], { type: 'application/json' });
        saveAs(blob, `volume-groups-${id}.json`);
    };

    const containerColumns = [
        { title: 'Name', dataIndex: 'name', key: 'name' },
        { title: 'Usage', dataIndex: 'usage_bytes', key: 'usage', render: (bytes: number) => formatBytes(bytes) },
        { title: 'Capacity', dataIndex: 'capacity_bytes', key: 'capacity', render: (bytes: number) => formatBytes(bytes) },
        {
            title: 'Utilization',
            key: 'utilization',
            render: (_: any, record: StorageContainer) => {
                const pct = record.capacity_bytes > 0 ? Math.round((record.usage_bytes / record.capacity_bytes) * 100) : 0;
                return <Progress percent={pct} size="small" strokeColor={pct > 80 ? '#ff4d4f' : pct > 60 ? '#faad14' : '#52c41a'} />;
            },
        },
        { title: 'RF', dataIndex: 'replication_factor', key: 'rf', width: 60 },
        {
            title: 'Compression',
            key: 'compression',
            width: 120,
            render: (_: any, record: StorageContainer) => (
                <Tag color={record.compression_enabled ? 'green' : 'default'}>
                    {record.compression_enabled ? 'Enabled' : 'Disabled'}
                </Tag>
            ),
        },
        {
            title: 'Actions',
            key: 'actions',
            width: 90,
            align: 'center' as const,
            render: (_: any, record: StorageContainer) => (
                <Button type="link" size="small" icon={<InfoCircleOutlined />} onClick={() => { setSelectedContainer(record); setContainerDetailVisible(true); }}>
                    Details
                </Button>
            ),
        },
    ];

    const vgColumns = [
        { title: 'Name', dataIndex: 'name', key: 'name' },
        { title: 'Disks', dataIndex: 'disk_count', key: 'disk_count', width: 80 },
        { title: 'Total Size', dataIndex: 'total_size_bytes', key: 'size', render: (bytes: number) => formatBytes(bytes) },
        { title: 'Attachments', dataIndex: 'attachment_list', key: 'attachments', render: (list: string[]) => list?.length || 0 },
        {
            title: 'Flash Mode',
            key: 'flash',
            width: 110,
            render: (_: any, record: VolumeGroup) => (
                <Tag color={record.flash_mode_enabled ? 'blue' : 'default'}>
                    {record.flash_mode_enabled ? 'Enabled' : 'Disabled'}
                </Tag>
            ),
        },
        {
            title: 'Actions',
            key: 'actions',
            width: 90,
            align: 'center' as const,
            render: (_: any, record: VolumeGroup) => (
                <Button type="link" size="small" icon={<InfoCircleOutlined />} onClick={() => { setSelectedVG(record); setVgDetailVisible(true); }}>
                    Details
                </Button>
            ),
        },
    ];

    const tabItems = [
        {
            key: 'containers',
            label: `Containers (${containers.length})`,
            children: (
                <div>
                    <div style={{ marginBottom: 16, textAlign: 'right' }}>
                        <Button icon={<DownloadOutlined />} onClick={handleExportContainersJson}>Export JSON</Button>
                    </div>
                    <Table dataSource={containers} columns={containerColumns} rowKey="uuid" pagination={false} />
                </div>
            ),
        },
        {
            key: 'volumegroups',
            label: `Volume Groups (${volumeGroups.length})`,
            children: (
                <div>
                    <div style={{ marginBottom: 16, textAlign: 'right' }}>
                        <Button icon={<DownloadOutlined />} onClick={handleExportVGsJson}>Export JSON</Button>
                    </div>
                    <Table dataSource={volumeGroups} columns={vgColumns} rowKey="uuid" pagination={{ pageSize: 20 }} />
                </div>
            ),
        },
    ];

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
                <Space>
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(`/dashboard/${id}`)}>Back</Button>
                    <Title level={3} style={{ margin: 0 }}>Storage</Title>
                </Space>
            </div>

            <Spin spinning={loading}>
                <Tabs defaultActiveKey="containers" items={tabItems} />
            </Spin>

            {/* Storage Container Detail Modal */}
            <Modal
                title="Storage Container Details"
                open={containerDetailVisible}
                onCancel={() => { setContainerDetailVisible(false); setSelectedContainer(null); }}
                footer={<Button onClick={() => { setContainerDetailVisible(false); setSelectedContainer(null); }}>Close</Button>}
                width={650}
            >
                {selectedContainer && (
                    <Descriptions column={1} bordered size="small">
                        <Descriptions.Item label="Name">{selectedContainer.name}</Descriptions.Item>
                        <Descriptions.Item label="UUID">{selectedContainer.uuid}</Descriptions.Item>
                        <Descriptions.Item label="Usage">{formatBytes(selectedContainer.usage_bytes)}</Descriptions.Item>
                        <Descriptions.Item label="Capacity">{formatBytes(selectedContainer.capacity_bytes)}</Descriptions.Item>
                        <Descriptions.Item label="Max Capacity">{formatBytes(selectedContainer.max_capacity_bytes)}</Descriptions.Item>
                        <Descriptions.Item label="Replication Factor">{selectedContainer.replication_factor}</Descriptions.Item>
                        <Descriptions.Item label="Compression">
                            <Tag color={selectedContainer.compression_enabled ? 'green' : 'default'}>
                                {selectedContainer.compression_enabled ? 'Enabled' : 'Disabled'}
                            </Tag>
                            {selectedContainer.compression_enabled && selectedContainer.compression_delay_in_secs != null && (
                                <span style={{ marginLeft: 8 }}>Delay: {selectedContainer.compression_delay_in_secs}s</span>
                            )}
                        </Descriptions.Item>
                        <Descriptions.Item label="Deduplication">
                            {selectedContainer.on_disk_dedup || 'OFF'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Fingerprint on Write">
                            {selectedContainer.finger_print_on_write || 'OFF'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Erasure Coding">
                            {selectedContainer.erasure_code || 'OFF'}
                        </Descriptions.Item>
                        <Descriptions.Item label="NFS Whitelist">
                            {selectedContainer.nfs_whitelist?.length > 0
                                ? selectedContainer.nfs_whitelist.join(', ')
                                : (selectedContainer.nfs_whitelist_inherited ? 'Inherited from cluster' : 'None')}
                        </Descriptions.Item>
                    </Descriptions>
                )}
            </Modal>

            {/* Volume Group Detail Modal */}
            <Modal
                title="Volume Group Details"
                open={vgDetailVisible}
                onCancel={() => { setVgDetailVisible(false); setSelectedVG(null); }}
                footer={<Button onClick={() => { setVgDetailVisible(false); setSelectedVG(null); }}>Close</Button>}
                width={600}
            >
                {selectedVG && (
                    <Descriptions column={1} bordered size="small">
                        <Descriptions.Item label="Name">{selectedVG.name}</Descriptions.Item>
                        <Descriptions.Item label="UUID">{selectedVG.uuid}</Descriptions.Item>
                        {selectedVG.description && (
                            <Descriptions.Item label="Description">{selectedVG.description}</Descriptions.Item>
                        )}
                        <Descriptions.Item label="Disk Count">{selectedVG.disk_count}</Descriptions.Item>
                        <Descriptions.Item label="Total Size">{formatBytes(selectedVG.total_size_bytes)}</Descriptions.Item>
                        <Descriptions.Item label="Attached VMs">
                            {selectedVG.attachment_list.length > 0
                                ? selectedVG.attachment_list.join(', ')
                                : 'None'}
                        </Descriptions.Item>
                        <Descriptions.Item label="iSCSI Target">
                            {selectedVG.iscsi_target || '-'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Authentication">
                            {selectedVG.enabled_authentications || '-'}
                        </Descriptions.Item>
                        <Descriptions.Item label="Flash Mode">
                            <Tag color={selectedVG.flash_mode_enabled ? 'blue' : 'default'}>
                                {selectedVG.flash_mode_enabled ? 'Enabled' : 'Disabled'}
                            </Tag>
                        </Descriptions.Item>
                    </Descriptions>
                )}
            </Modal>
        </div>
    );
};

export default StoragePage;
